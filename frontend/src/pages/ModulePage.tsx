import { PageHeader } from '../components/common/PageParts'
import { Card, EmptyState, PrimaryButton, StatusBadge } from '../components/common/Common'

export interface ModulePageProps { title:string; description:string; breadcrumb:string }
export default function ModulePage({title,description,breadcrumb}:ModulePageProps){return <><PageHeader title={title} description={description} breadcrumbs={[{label:'Axionix'},{label:breadcrumb}]} actions={<PrimaryButton disabled title="Database functionality is not yet configured">New {title.replace(/s$/,'')}</PrimaryButton>}/><Card><EmptyState title={`${title} records are not yet available`} description="This module is prepared for integration. No records or operational statistics are shown until the verified Supabase schema is connected." action={<StatusBadge tone="amber">Development placeholder</StatusBadge>}/></Card></>}
