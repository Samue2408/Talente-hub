-- Perfil del usuario: teléfono de contacto (editable por el propio usuario).
-- Nullable para no afectar cuentas existentes.
ALTER TABLE usuarios
ADD COLUMN telefono TEXT;
