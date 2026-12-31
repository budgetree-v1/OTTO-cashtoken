type Props = { on: boolean; label: string; disabled?: boolean; onChange: () => void };

const Toggle = ({ on, label, disabled, onChange }: Props) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    title={on ? "Active" : "Inactive"}
    disabled={disabled}
    onClick={onChange}
    className={`relative w-10 h-5 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
      on ? "bg-[#059669]" : "bg-gray-300"
    }`}
  >
    <span
      className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
        on ? "translate-x-5" : ""
      }`}
    />
  </button>
);

export default Toggle;
