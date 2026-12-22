// Copy only the sources resolved by import-source into the release compiler.
// The standalone measurements also exercise experiments outside the game.
export const gameImports = ['flight','controller','samples','ephemeris','transfer','traffic','jurisdiction','radiopath']
export const experiments = ['gravity','impact']
export const measuredModules = [...gameImports, ...experiments]
export const independentTests = ['ephemeris','transfer','traffic','jurisdiction','radiopath',...experiments]
  .map(name=>'tests/'+name+'.mjs')
