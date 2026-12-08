/**
 * Noms de rues réels, un jeu par arrondissement.
 *
 * La géométrie de la scène est procédurale, mais le nom affiché doit pouvoir
 * être reconnu : c'est le seul lien au Paris réel de la vue de rue.
 */

export const STREET_NAMES: Record<number, readonly string[]> = {
  1: ['Rue de Rivoli', "Rue de l'Amiral-de-Coligny", 'Rue Saint-Honoré'],
  2: ['Boulevard des Italiens', 'Rue Montorgueil', 'Rue Vivienne'],
  3: ['Rue de Bretagne', 'Rue du Temple', 'Boulevard de Sébastopol'],
  4: ['Rue de Rivoli', 'Rue des Rosiers', "Quai de l'Hôtel-de-Ville"],
  5: ['Boulevard Saint-Michel', 'Rue Mouffetard', 'Rue Soufflot'],
  6: ['Boulevard Saint-Germain', 'Rue de Rennes', 'Rue de Vaugirard'],
  7: ['Rue de Babylone', 'Boulevard Raspail', 'Rue de Grenelle'],
  8: ['Avenue des Champs-Élysées', 'Rue du Faubourg-Saint-Honoré', 'Avenue Montaigne'],
  9: ['Boulevard Haussmann', "Rue de la Chaussée-d'Antin", 'Boulevard des Capucines'],
  10: ['Boulevard de Strasbourg', 'Rue du Faubourg-Saint-Denis', 'Quai de Valmy'],
  11: ['Rue Oberkampf', 'Boulevard Voltaire', 'Rue de la Roquette'],
  12: ['Rue de Reuilly', 'Avenue Daumesnil', 'Boulevard Diderot'],
  13: ['Avenue des Gobelins', 'Boulevard de Port-Royal', 'Rue Mouffetard'],
  14: ['Avenue du Maine', 'Boulevard du Montparnasse', 'Rue de la Gaîté'],
  15: ['Rue de la Convention', 'Rue de Vaugirard', 'Boulevard de Grenelle'],
  16: ['Avenue de Versailles', 'Rue de Passy', 'Avenue Mozart'],
  17: ['Avenue de Clichy', 'Rue des Dames', 'Boulevard des Batignolles'],
  18: ['Rue Lepic', 'Boulevard de Clichy', 'Rue des Abbesses'],
  19: ['Avenue Jean-Jaurès', 'Rue de Belleville', 'Boulevard de la Villette'],
  20: ['Rue de Ménilmontant', 'Boulevard de Charonne', 'Rue de Bagnolet'],
}

export function streetNameFor(zoneId: number): string {
  const names = STREET_NAMES[zoneId]
  return names?.[0] ?? 'Rue sans nom'
}
