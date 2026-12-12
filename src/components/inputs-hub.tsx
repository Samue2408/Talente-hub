"use client";

import { useState } from "react";
import IconsByName from "./iconsByName";

const labelClassName = "ui-field-label";
const controlClassName = "ui-field-control flex items-center gap-2.5";
const inputClassName = "min-w-0 flex-1 bg-transparent text-(--foreground) outline-none placeholder:text-(--muted)";
const errorClassName = "border-(--color-danger)";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    icon?: string,
    id: string,
    name?: string,
    label?: string,
    error?: string,
    showPasswordToggle?: boolean,
}

export default function InputsHub({
    type = "text",
    placeholder = "",
    icon,
    id,
    name,
    label,
    error,
    showPasswordToggle = false,
    defaultValue,
    className = "",
    ...inputProps
}: InputProps) {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const inputName = name ?? id;
    const inputType = type === "password" && showPasswordToggle && passwordVisible ? "text" : type;

    return (
        <div className="relative">
            {label && (
                <label htmlFor={id} className={labelClassName}>{label}</label>
            )}
            <div className={`${controlClassName} ${error ? errorClassName : ""}`}>
                {icon && <IconsByName size={18} strokeWidth={2} name={icon} className="shrink-0 text-(--muted)" aria-hidden="true" />}
                <input
                    {...inputProps}
                    id={id}
                    name={inputName}
                    type={inputType}
                    placeholder={placeholder}
                    className={`${inputClassName} ${className}`}
                    aria-invalid={Boolean(error)}
                    defaultValue={defaultValue}
                />
                {type === "password" && showPasswordToggle && (
                    <button
                        type="button"
                        aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => setPasswordVisible((visible) => !visible)}
                        className="shrink-0 rounded p-1 text-(--muted) hover:text-(--foreground)"
                    >
                        <IconsByName
                            name={passwordVisible ? "eye-off" : "eye"}
                            size={18}
                            aria-hidden="true"
                        />
                    </button>
                )}
            </div>
            {error && <p className="mt-1.5 text-xs text-(--color-danger)">{error}</p>}
        </div>
    )
}
