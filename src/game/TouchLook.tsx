import { useFrame, useThree } from "@react-three/fiber";
import { play, touch } from "./play";

// On phones there is no pointer lock, so the camera is driven by the left-thumb drag
export default function TouchLook() {
  const camera = useThree((s) => s.camera);

  useFrame(() => {
    if (!play.touch) return;
    camera.rotation.order = "YXZ";
    camera.rotation.set(touch.pitch, touch.yaw, 0);
  });

  return null;
}
