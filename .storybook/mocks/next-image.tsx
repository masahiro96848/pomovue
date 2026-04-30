import React from "react";

type Props = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
};

const NextImage = ({ src, alt, width, height, className }: Props) => (
  <img src={src} alt={alt} width={width} height={height} className={className} />
);

export default NextImage;
