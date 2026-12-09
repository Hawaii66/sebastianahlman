import { SimulateBalls, type ImageBuffer } from "@sebastianahlman/verlet";

type Request = {
  image: ImageBuffer;
};

self.onmessage = (event: MessageEvent<Request>) => {
  const animation = SimulateBalls(event.data.image);
  const transfers = animation.frames.map(
    (frame) => frame.positions.buffer as ArrayBuffer,
  );
  self.postMessage(animation, { transfer: transfers });
};
