import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide } from "three";
import type { Mesh } from "three";

const vertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragment = /* glsl */ `
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y, 0.0, 1.0);

  vec3 zenith  = vec3(0.02, 0.03, 0.12);
  vec3 mid     = vec3(0.20, 0.05, 0.34);
  vec3 horizon = vec3(0.60, 0.10, 0.50);

  vec3 col = mix(horizon, mid, smoothstep(0.0, 0.35, h));
  col = mix(col, zenith, smoothstep(0.25, 0.9, h));

  // cyan glow band right at the horizon
  col += vec3(0.0, 0.7, 0.9) * exp(-abs(vDir.y) * 18.0) * 0.35;

  // below the horizon fades to dark
  col = mix(col, vec3(0.03, 0.04, 0.09), 1.0 - smoothstep(-0.2, 0.0, vDir.y));

  gl_FragColor = vec4(col, 1.0);
}
`;

export default function Sky() {
  const ref = useRef<Mesh>(null);

  // The sky sphere follows the camera so you can never reach its edge
  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position);
  });

  return (
    <mesh
      ref={ref}
      renderOrder={-10}
      frustumCulled={false}
      userData={{ noHit: true }}
    >
      <sphereGeometry args={[300, 32, 16]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </mesh>
  );
}
