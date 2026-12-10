import {
  SimulateBalls,
  type BallOptions,
  type ImageBuffer,
} from "@sebastianahlman/verlet";

type Request = {
  image: ImageBuffer;
  options?: BallOptions;
};

self.onmessage = (event: MessageEvent<Request>) => {
  const animation = SimulateBalls(event.data.image, event.data.options);
  const transfers = animation.frames.map(
    (frame) => frame.positions.buffer as ArrayBuffer,
  );
  self.postMessage(animation, { transfer: transfers });
};
