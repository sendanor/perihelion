// Copy only the sources resolved by import-source into the release compiler.
// The standalone measurements also exercise experiments outside the game.
export const gameImports = ['flight','controller','samples','ephemeris','transfer','traffic','jurisdiction','radiopath','impact','salvo','flyby','lifesupport','weather']
export const experiments = ['gravity','siteframe']
export const measuredModules = [...gameImports, ...experiments]
export const independentTests = ['ephemeris','transfer','traffic','jurisdiction','radiopath','impact','flyby','climate',...experiments]
  .map(name=>'tests/'+name+'.mjs')
