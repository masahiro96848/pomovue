import React from "react";

type Props = {
  href: string;
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
};

const NextLink = ({ href, children, className, ...props }: Props) => (
  <a href={href} className={className} {...props}>
    {children}
  </a>
);

export default NextLink;
