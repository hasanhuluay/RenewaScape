
export const vsTerrain = `
    precision highp float;

    varying vec3 w_pos;
    varying vec3 w_nv;
    varying vec2 o_uv;

    uniform mat4 M;

    void main()
    {   
        o_uv          = uv;
        w_nv          = mat3(M) * normal;
        vec4 worldPos = M * vec4(position, 1.0);
        w_pos         = worldPos.xyz;
        gl_Position   = projectionMatrix  * modelViewMatrix  * worldPos;
    }
`;


export const fsTerrain = `
    precision mediump float;

    varying vec3 w_pos;
    varying vec3 w_nv;
    varying vec2 o_uv;

    uniform sampler2D grassTexture;
    uniform sampler2D grassBumpTexture;
    uniform vec2 repeat;

    uniform vec3 lightPosition;  // Spotlight position
    uniform vec3 lightDirection; // Spotlight direction
    uniform float spotCutoff;    // Spotlight cutoff angle in radians
    uniform float spotExponent;  // Spotlight exponent

    void main()
    {
        vec2 uv = o_uv;
        uv = repeat * o_uv;

        vec3  N       = normalize(w_nv);
        vec3  dp1     = dFdx( w_pos );
        vec3  dp2     = dFdy( w_pos );
        vec2  duv1    = dFdx( uv );
        vec2  duv2    = dFdy( uv );
        vec3  dp2perp = cross(dp2, N);
        vec3  dp1perp = cross(N, dp1);
        vec3  T       = dp2perp * duv1.x + dp1perp * duv2.x;
        vec3  B       = dp2perp * duv1.y + dp1perp * duv2.y;
        float invmax  = inversesqrt(max(dot(T, T), dot(B, B)));
        mat3  tm      = mat3(T * invmax, B * invmax, N);
        mat3  tbn_inv = mat3(vec3(tm[0].x, tm[1].x, tm[2].x), vec3(tm[0].y, tm[1].y, tm[2].y), vec3(tm[0].z, tm[1].z, tm[2].z));

        vec3  L    = tbn_inv * normalize(lightPosition - w_pos);
        float spotEffect = dot(normalize(lightDirection), -L);
        float spotAttenuation = smoothstep(spotCutoff, spotCutoff + 0.1, spotEffect);
        vec3  mapN = normalize(texture2D(grassBumpTexture, uv.st).xyz * 2.0 -1.0); 
        float kd   = max(0.0, dot(mapN, L));


        vec3 color     = texture2D(grassTexture, o_uv.st).rgb;
        vec3 light_col = spotAttenuation * (0.0 + kd) * color.rgb;
        gl_FragColor   = vec4(clamp(light_col, 0.0, 1.0), 1.0);
    }
`;

export const vsTerrainBump = `
    varying vec2 vUv;


    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export const fsTerrainBump = `
    // Fragment Shader
    precision highp float;

    uniform sampler2D map;
    uniform sampler2D bumpMap;

    varying vec2 vUv;

    uniform vec3 pointLightPosition;
    uniform vec3 pointLightColor;

    uniform vec2 repeat;

    void main() {
        vec2 uv = repeat * vUv;

        vec4 diffuseColor = texture2D(map, vUv);
        vec4 bumpColor = texture2D(bumpMap, uv);

        vec3 normal = normalize(bumpColor.rgb * 2.0 - 1.0);
        vec3 lightDirection = normalize(pointLightPosition - vec3(0.0, 0.0, 0.0));
        float diffuse = max(dot(normal, lightDirection), 0.0);

        vec3 specularColor = vec3(1.0, 1.0, 1.0);
        vec3 viewDirection = normalize(vec3(0.0, 0.0, 1.0));
        vec3 reflectionDirection = reflect(-lightDirection, normal);
        float shininess = 50.0;
        float specular = pow(max(dot(reflectionDirection, viewDirection), 0.0), shininess);

        gl_FragColor = vec4(diffuseColor.rgb * diffuse + specularColor * specular, diffuseColor.a);
    }
`;

export const vsSourceSkybox = `
    varying vec3 vWorldPosition;

    void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = vec3(-worldPosition.z, worldPosition.y, -worldPosition.x);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export const fsSourceSkybox = `
    uniform samplerCube cubemap;
    varying vec3 vWorldPosition;

    void main(){
        vec3 normalizedVWorldPosition = normalize(vWorldPosition);
        vec3 outcolor = textureCube(cubemap, normalizedVWorldPosition).rgb;

        gl_FragColor = vec4(outcolor, 1.0);
    }
`;

export const vsSourceSun = `
    varying vec3 vWorldPosition;

    void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = vec3(-worldPosition.z, worldPosition.y, -worldPosition.x);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export const fsSourceSun = `
    uniform sampler2D sun;
    varying vec3 vWorldPosition;

    void main(){
        vec3 normalizedVWorldPosition = normalize(vWorldPosition);
        vec3 outcolor = texture2D(sun, normalizedVWorldPosition.st).rgb;

        gl_FragColor = vec4(outcolor, 1.0);
    }
`;

export const vsTerrainMaterial = `
    varying vec2 vUv;
    varying float height;
    void main() {
        vUv = uv;
        height = 2.0*position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export const fsTerrainMaterial = `
    uniform sampler2D grassTexture;
    uniform sampler2D snowTexture;
    uniform sampler2D dirtTexture;
    uniform float snowThreshold;
    uniform float dirtThreshold;
    varying vec2 vUv;
    varying float height;
    void main() {

        vec4 dirtColor = texture2D(dirtTexture, vUv);
        vec4 grassColor = texture2D(grassTexture, vUv);
        vec4 snowColor = texture2D(snowTexture, vUv);

        float snowBlend = smoothstep(snowThreshold - 10.0, snowThreshold, height);
        float dirtBlend = smoothstep(dirtThreshold - 10.0, dirtThreshold, height);

        vec4 terrainColor = mix(dirtColor, grassColor, dirtBlend);
        terrainColor = mix(terrainColor, snowColor, snowBlend);

        gl_FragColor = terrainColor;
    }
`;

export const bladeVertexShader = `
    void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

export const bladeFragmentShader = `
    void main() {
        gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
    }
`;

export const baseVertexShader = `
    varying vec3 normalInterp;
    varying vec3 vertPos;

    void main(){
        vec4 vertPos4 = modelViewMatrix * vec4(position, 1.0);
        vertPos = vec3(vertPos4) / vertPos4.w;
        normalInterp = normalMatrix * normal;
        gl_Position = projectionMatrix * vertPos4;
    }
`;

export const baseFragmentShader = `
    precision mediump float;
    varying vec3 normalInterp;  // Surface normal
    varying vec3 vertPos;       // Vertex position

    uniform float Ka;   // Ambient reflection coefficient
    uniform float Kd;   // Diffuse reflection coefficient
    uniform float Ks;   // Specular reflection coefficient
    uniform float shininessVal; // Shininess
    // Material color
    uniform vec3 ambientColor;
    uniform vec3 diffuseColor;
    uniform vec3 specularColor;

    uniform vec3 generalLightPos;
    uniform vec3 sunPos; 
    uniform vec3 generalLightColor;
    uniform vec3 sunColor; 


    void main() {
        vec3 N = normalize(normalInterp);
        vec3 V = normalize(-vertPos); // Vector to viewer
    
        // Light 1 (generalLight)
        vec3 L1 = normalize(generalLightPos - vertPos);
        float lambertian1 = max(dot(N, L1), 0.0);                                         
        float specular1 = 0.0;
        if (lambertian1 > 0.0) {
            vec3 R1 = reflect(-L1, N); // Reflected light vector
            // Compute the specular term for light 1
            float specAngle1 = max(dot(R1, V), 0.0);
            specular1 = pow(specAngle1, shininessVal);
        }
    
        // Light 2 (sun)
        vec3 L2 = normalize(sunPos - vertPos);
        float distanceFactor = 1.0;
        if(sunPos.y < 500.0 && sunPos.y > 0.0) {
            distanceFactor = sunPos.y/500.0;
        }
        else if(sunPos.y <= 0.0) {
            distanceFactor = 0.0;
        }
        float lambertian2 = max(dot(N, L2), 0.0) * distanceFactor;
        float specular2 = 0.0;
        if (lambertian2 > 0.0) {
            vec3 R2 = reflect(-L2, N); // Reflected light vector
            // Compute the specular term for light 2
            float specAngle2 = max(dot(R2, V), 0.0);
            specular2 = pow(specAngle2, shininessVal);
        }
    
        // Combine the contributions from both lights with their respective colors
        vec3 finalColor = Ka * ambientColor +
                          Kd * (lambertian1 * diffuseColor * generalLightColor + lambertian2 * diffuseColor * sunColor) +
                          Ks * (specular1 * specularColor * generalLightColor + specular2 * specularColor * sunColor);
    
        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

export const starterVertexShader = `
    precision highp float;
    uniform float smash;
    varying vec3 fNormal;

    void main()
    {
        fNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix *  modelViewMatrix * vec4(position.x,position.y+smash,position.z, 1.0) ;
    }
`;

export const starterFragmentShader = `
    precision highp float;
    varying vec3 fNormal;
    uniform float time;

    void main()
    {
        float theta = time*20.0;
        
        vec3 dir1 = vec3(cos(theta),0,sin(theta)); 
        vec3 dir2 = vec3(sin(theta),0,cos(theta));
        
        float diffuse1 = pow(dot(fNormal,dir1),2.0);
        float diffuse2 = pow(dot(fNormal,dir2),2.0);
        
        vec3 col1 = diffuse1 * vec3(1,0,0);
        vec3 col2 = diffuse2 * vec3(0,0,1);
        
        gl_FragColor = vec4(col1 + col2, 1.0);
    }
`;

export const toonVertexShader = `

    uniform vec3 lightWorldPosition;
    uniform vec3 viewWorldPosition;

    uniform mat4 worldInverseTranspose;

    varying vec3 vNormal;

    varying vec3 vSurfaceToLight;
    varying vec3 vSurfaceToView;

    void main() {
        gl_Position = projectionMatrix *  modelViewMatrix * vec4(position,1.0);
        vNormal = mat3(worldInverseTranspose) * normal;
        vec3 surfaceWorldPosition = position;
        vSurfaceToLight = lightWorldPosition - surfaceWorldPosition;
        vSurfaceToView = viewWorldPosition - surfaceWorldPosition;
    }
`;


export const toonFragmentShader = `
    precision mediump float;

    // Passed in from the vertex shader.
    varying vec3 vNormal;
    varying vec3 vSurfaceToLight;
    varying vec3 vSurfaceToView;

    uniform vec3 color;
    uniform vec3 lightDir;
    uniform float limit;   

    void main() {
        float distanceFactor = 1.0;
        if(vSurfaceToLight.y < 500.0 && vSurfaceToLight.y > 250.0) {
            distanceFactor = sqrt(sqrt(vSurfaceToLight.y/500.0));
        }
        else if(vSurfaceToLight.y <= 250.0) {
            distanceFactor = sqrt(sqrt(0.5));
        }
        vec3 normal = normalize(vNormal);
        vec3 surfaceToLightDirection = normalize(vSurfaceToLight);
        vec3 surfaceToViewDirection = normalize(vSurfaceToView);
        vec3 halfVector = normalize(surfaceToLightDirection + surfaceToViewDirection);

        float light = 0.0;
        float dotFromDirection = dot(surfaceToLightDirection, -(lightDir));
        vec4 uColor = vec4(0.0, 0.0, 0.0, 1.0);
        float k = 0.9;
        if (dotFromDirection >= cos(limit)) {
            k=1.0;
        }
        else if (dotFromDirection >= cos(2.0*limit)) {
            k=0.95;
        }
        light = dot(normal, surfaceToLightDirection);
        if (light > 0.75)
            uColor = vec4(k*color, 1.0);
        else if (light > 0.5)
            uColor = vec4(5.0 *k*color.x / 6.0, 5.0 *k*color.y / 6.0, 5.0 * k*color.z / 6.0, 1.0);
        else if (light > 0.25)
            uColor = vec4(4.0*k*color.x / 6.0,4.0* k*color.y / 6.0,4.0* k*color.z / 6.0, 1.0);
        else
            uColor = vec4(3.0*k*color.x / 6.0,3.0* k*color.y / 6.0,3.0* k*color.z / 6.0, 1.0);
        
        if(distanceFactor < 1.0) {
            uColor = vec4(distanceFactor * k*color.x / 2.0, distanceFactor *k*color.y / 2.0, distanceFactor *k*color.z / 2.0, 1.0);
        }
        gl_FragColor = uColor;

    }

`;