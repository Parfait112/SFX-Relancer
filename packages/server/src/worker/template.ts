export type TemplateVars = {
  nom_client: string
  numero_cotation: string
  libelle_cotation: string
  date_transmission: string
  type_transport: string
  numero_relance: string
}

export function substituteVariables(template: string, vars: TemplateVars): string {
  return template
    .replace(/\{\{nom_client\}\}/g, vars.nom_client)
    .replace(/\{\{numero_cotation\}\}/g, vars.numero_cotation)
    .replace(/\{\{libelle_cotation\}\}/g, vars.libelle_cotation)
    .replace(/\{\{date_transmission\}\}/g, vars.date_transmission)
    .replace(/\{\{type_transport\}\}/g, vars.type_transport)
    .replace(/\{\{numero_relance\}\}/g, vars.numero_relance)
}
