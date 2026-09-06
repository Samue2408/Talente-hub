import IconsByName from "./iconsByName";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    icon: string,
    id: string,
    name?: string,
    label?: string,
    error?: string,
}

export default function InputsHub({ type = "text", placeholder = "", icon, id, name, label, error, defaultValue }: InputProps) {
    const inputName = name ?? id;

    return (
        <div className="relative">
            {label && (
                <label htmlFor={id} className="font-mono text-(--color-primary) font-semibold">{label}</label>
            )}
            <div className={`bg-background py-3 px-4 flex items-center gap-2.5 rounded-lg w-full mt-1.5 ${error ? 'border border-red-500' : ''}`}>
                <IconsByName size={18} strokeWidth={2.3} name={icon} />
                <input id={id} name={inputName} type={type} placeholder={placeholder} className="w-full" aria-invalid={Boolean(error)} defaultValue={defaultValue}/>
            </div>
            {error && <p className="absolute -bottom-4 text-red-600 text-xs mt-1">{error}</p>}
        </div>
    )
}