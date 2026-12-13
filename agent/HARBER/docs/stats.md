# Statistiques - genere par Show-Stats.ps1

> Ne pas editer a la main : ce fichier est produit depuis `data/police.json` et `data/armes.json`.

## Unites

| Famille | Unite | att. | def. | mob. | Somme | Cout | Somme/pt | PV | Recharge |
| --- | --- | --: | --: | --: | --: | --: | --: | --: | --: |
| elite | GIGN | 10 | 9 | 9 | 28 | 7 | 4 | 180 | 11 s |
| elite | RAID | 10 | 8 | 10 | 28 | 7 | 4 | 160 | 10 s |
| maintien_de_l_ordre | Mobile | 5 | 9 | 6 | 20 | 4 | 5 | 180 | 14 s |
| maintien_de_l_ordre | CRS | 4 | 10 | 5 | 19 | 4 | 4.8 | 200 | 15 s |
| police_nationale | Major | 6 | 8 | 5 | 19 | 2 | 9.5 | 160 | 15 s |
| police_nationale | Brigadier | 6 | 6 | 6 | 18 | 2 | 9 | 120 | 14 s |
| police_nationale | Commissaire | 4 | 10 | 4 | 18 | 3 | 6 | 200 | 16 s |
| police_nationale | Gardien | 4 | 5 | 6 | 15 | 1 | 15 | 100 | 14 s |
| specialisee | BRI | 9 | 7 | 8 | 24 | 5 | 4.8 | 140 | 12 s |
| specialisee | BAC | 8 | 5 | 9 | 22 | 3 | 7.3 | 100 | 11 s |
| specialisee | Motard | 4 | 3 | 10 | 17 | 1 | 17 | 60 | 10 s |
| specialisee | Canine | 6 | 4 | 6 | 16 | 1 | 16 | 80 | 14 s |

## Armes

| Arme | Tier | Nom | att. | def. | mob. | Cout | Escalade | Trait |
| --- | :-: | --- | --: | --: | --: | --: | :-: | --- |
| Matraque | 1 | Matraque telescopique | +2 | 0 | 0 | 0 | 1 |  |
| Matraque | 2 | Baton de defense 70 cm | +4 | 0 | 0 | 1 | 1 |  |
| Matraque | 3 | Tonfa | +5 | +1 | 0 | 1 | 1 | parade |
| Bouclier | 1 | Bouclier anti-emeute | 0 | +3 | -1 | 1 | 0 |  |
| Bouclier | 2 | Pavois | 0 | +6 | -2 | 2 | 0 |  |
| Bouclier | 3 | Bouclier de siege | 0 | +9 | -3 | 3 | 0 | impermeable |
| Lacrymogene | 1 | Fumigene | 0 | 0 | 0 | 1 | 1 | masque |
| Lacrymogene | 2 | Grenade lacrymogene | +3 | 0 | 0 | 2 | 2 |  |
| Lacrymogene | 3 | Lanceur de grenades | +6 | 0 | 0 | 3 | 3 | nuage_persistant |
| Lance a eau | 1 | Lance a eau portative | +2 | +1 | 0 | 1 | 1 |  |
| Lance a eau | 2 | Fourgon-citerne | +4 | +2 | -1 | 3 | 2 |  |
| Lance a eau | 3 | Canon a eau | +7 | +3 | -2 | 5 | 2 | repousse |
| Pistolet a impulsion electrique | 1 | PIE simple | +3 | 0 | 0 | 1 | 2 |  |
| Pistolet a impulsion electrique | 2 | PIE double | +4 | 0 | 0 | 2 | 2 | double_cible |
| Pistolet a impulsion electrique | 3 | PIE a cartouche longue portee | +5 | 0 | 0 | 3 | 2 | recharge_courte |
| Armes a feu | 1 | Pistolet de dotation | +5 | 0 | 0 | 2 | 3 |  |
| Armes a feu | 2 | Fusil a pompe | +7 | +1 | 0 | 4 | 3 |  |
| Armes a feu | 3 | Fusil d'assaut | +10 | 0 | 0 | 6 | 4 | suppressif |
| Dissuasion sonore | 1 | Megaphone | 0 | +1 | 0 | 0 | 0 | sommation |
| Dissuasion sonore | 2 | Sirene de dispositif | 0 | +2 | 0 | 1 | 0 |  |
| Dissuasion sonore | 3 | Diffuseur sonore directionnel | 0 | +3 | 0 | 2 | 1 | dispersion |
| Drone d'observation | 1 | Drone d'observation | 0 | 0 | +2 | 1 | 0 | vision_simple |
| Drone d'observation | 2 | Camera thermique | 0 | 0 | +3 | 2 | 0 | vision_double |
| Drone d'observation | 3 | Detecteur de mouvement | 0 | 0 | +4 | 3 | 0 | alerte_precoce |
| Barrieres | 1 | Barriere Vauban | 0 | +2 | -1 | 0 | 0 |  |
| Barrieres | 2 | Herse | 0 | +4 | -2 | 1 | 0 |  |
| Barrieres | 3 | Cheval de frise | 0 | +6 | -3 | 2 | 1 | blessant |
| Chien de police | 1 | Chien de recherche | +1 | 0 | +1 | 1 | 0 | detection |
| Chien de police | 2 | Chien de defense | +3 | +1 | 0 | 2 | 0 |  |
| Chien de police | 3 | Chien de piste | +4 | 0 | +2 | 3 | 0 | pistage |
| Outillage de force | 1 | Pied-de-biche | +2 | 0 | 0 | 1 | 0 |  |
| Outillage de force | 2 | Belier | +4 | 0 | 0 | 2 | 1 |  |
| Outillage de force | 3 | Belier hydraulique | +6 | 0 | 0 | 3 | 1 | ouverture |

