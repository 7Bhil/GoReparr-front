export const beninData = {
  departments: [
    {
      name: 'Alibori',
      communes: ['Banikoara', 'Gogounou', 'Kandi', 'Karimama', 'Malanville', 'Ségbana'],
    },
    {
      name: 'Atakora',
      communes: ['Boukoumbé', 'Cobly', 'Kérou', 'Kouandé', 'Matéri', 'Natitingou', 'Péhunco', 'Tanguiéta', 'Toucountouna'],
    },
    {
      name: 'Atlantique',
      communes: ['Abomey-Calavi', 'Allada', 'Kpomassè', 'Ouidah', 'Sô-Ava', 'Toffo', 'Tori-Bossito', 'Zè'],
    },
    {
      name: 'Borgou',
      communes: ['Bembèrèkè', 'Kalalé', "N'Dali", 'Nikki', 'Parakou', 'Pèrèrè', 'Sinendé', 'Tchaourou'],
    },
    {
      name: 'Collines',
      communes: ['Bantè', 'Dassa-Zoumè', 'Glazoué', 'Ouèssè', 'Savalou', 'Savè'],
    },
    {
      name: 'Couffo',
      communes: ['Aplahoué', 'Djakotomey', 'Dogbo', 'Klouékanmè', 'Lalo', 'Toviklin'],
    },
    {
      name: 'Donga',
      communes: ['Bassila', 'Copargo', 'Djougou', 'Ouaké'],
    },
    {
      name: 'Littoral',
      communes: ['Cotonou'],
    },
    {
      name: 'Mono',
      communes: ['Athiémé', 'Bopa', 'Comè', 'Grand-Popo', 'Houéyogbé', 'Lokossa'],
    },
    {
      name: 'Ouémé',
      communes: ['Adjarra', 'Adjohoun', 'Aguégués', 'Akpro-Missérété', 'Avrankou', 'Bonou', 'Dangbo', 'Porto-Novo', 'Sèmè-Podji'],
    },
    {
      name: 'Plateau',
      communes: ['Adja-Ouèrè', 'Ifangni', 'Kétou', 'Pobè', 'Sakété'],
    },
    {
      name: 'Zou',
      communes: ['Abomey', 'Agbangnizoun', 'Bohicon', 'Covè', 'Djidja', 'Ouinhi', 'Za-Kpota', 'Zagnanado', 'Zogbodomey'],
    },
  ],
}

export const ALL_BENIN_COMMUNES = Array.from(
  new Set(beninData.departments.flatMap((dept) => dept.communes))
).sort((a, b) => a.localeCompare(b, 'fr'))

export default beninData
