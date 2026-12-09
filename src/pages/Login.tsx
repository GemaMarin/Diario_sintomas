import { useApp } from '../lib/AppData';

export function Login() {
  const { signIn } = useApp();
  return (
    <div className="login">
      <img className="logo" src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
      <h1>Diario de Migrañas</h1>
      <p className="muted">
        Registra tus migrañas, lo que pudo provocarlas y la medicación, y genera un informe para llevar al médico.
      </p>
      <button className="btn primary big block" onClick={signIn}>
        Entrar con Google
      </button>
      <p className="small muted">
        Tus datos se guardan en tu cuenta y se sincronizan entre el móvil y el ordenador. Solo tú puedes verlos.
      </p>
    </div>
  );
}
