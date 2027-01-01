export default function Signature({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`font-script text-red ${className}`.trim()}
    >
      Rithika
    </span>
  );
}

