import {Button} from './ui/button';
export function Loading(){return <div className="panel" role="status" aria-label="Se încarcă"><div className="skeleton"/><div className="skeleton"/><div className="skeleton"/></div>}
export function Empty({message='Nu există înregistrări pentru selecția curentă.'}:{message?:string}){return <div className="panel muted" role="status">{message}</div>}
export function ErrorState({retry}:{retry:()=>void}){return <div className="panel" role="alert">Datele nu au putut fi încărcate. <Button onClick={retry}>Reîncearcă</Button></div>}
