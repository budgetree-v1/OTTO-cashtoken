import type { ReactNode } from "react";

const PhoneFrame = ({
  children,
  title,
}: {
  children: ReactNode;
  title?: string;
}) => (
  <div className="flex flex-col items-center">
    {title && (
      <p className="mb-3 text-sm font-medium text-gray-500">{title}</p>
    )}
    <div className="relative w-[320px] rounded-[2.5rem] border-[6px] border-gray-800 bg-gray-900 p-2 shadow-2xl">
      <div className="absolute left-1/2 top-3 h-5 w-24 -translate-x-1/2 rounded-full bg-gray-800" />
      <div className="h-[580px] overflow-hidden rounded-[2rem] bg-white">
        {children}
      </div>
      <div className="absolute bottom-2 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-gray-700" />
    </div>
  </div>
);

export default PhoneFrame;
