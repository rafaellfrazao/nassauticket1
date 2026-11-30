export default function Aviso({ children }) {
  if (!children) return null;
  return <div className="aviso erro" role="alert">{children}</div>;
}
