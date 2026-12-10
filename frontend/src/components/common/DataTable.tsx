import type { ReactNode } from 'react'

export function DataTable({headers,children}:{headers:string[];children:ReactNode}) { return <div className="overflow-x-auto"><table className="w-full border-collapse text-left"><thead><tr className="border-b border-slate-200 bg-slate-50">{headers.map(h=><th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div> }
