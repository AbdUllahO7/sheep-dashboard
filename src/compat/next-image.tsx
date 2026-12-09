import React from "react";

export interface NextImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt?: string;
  width?: number | string;
  height?: number | string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
}

export default function Image({
  src,
  alt = "",
  width,
  height,
  fill,
  priority,
  unoptimized,
  className,
  style,
  ...props
}: NextImageProps) {
  const fillStyle: React.CSSProperties = fill
    ? {
        position: "absolute",
        height: "100%",
        width: "100%",
        inset: 0,
        objectFit: "cover",
      }
    : {};

  return (
    <img
      src={src}
      alt={alt}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      className={className}
      style={{ ...fillStyle, ...style }}
      loading={priority ? "eager" : "lazy"}
      {...props}
    />
  );
}
