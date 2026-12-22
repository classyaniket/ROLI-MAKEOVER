interface TextFieldProps {
  id: string;
  label: string;
  type?: 'text' | 'email';
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
  maxLength?: number;
}

export function TextField({ id, label, type = 'text', onChange, ...rest }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        name={id}
        className="input"
        type={type}
        onChange={(e) => onChange(e.target.value)}
        required
        {...rest}
      />
    </div>
  );
}
