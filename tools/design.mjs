// Values are fractions of the corresponding MPFB adult target deltas.
export const blend = {
  'macrodetails/african-female-young': .36,
  'macrodetails/asian-female-young': .26,
  'macrodetails/caucasian-female-young': .38,
  'macrodetails/universal-female-young-averagemuscle-minweight': .32,
  'macrodetails/universal-female-young-maxmuscle-averageweight': .09,
  'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions': .69,
  'macrodetails/height/female-young-averagemuscle-averageweight-maxheight': .26,
  'head/head-diamond': .23, 'head/head-oval': .11,
  'chin/chin-width-decr': .13, 'chin/chin-prominent-incr': .08,
  'nose/nose-scale-horiz-decr': .115, 'nose/nose-point-up': .075,
  'nose/nose-width2-decr': .068, 'nose/nose-base-up': .05,
  'mouth/mouth-upperlip-volume-incr': .17, 'mouth/mouth-lowerlip-volume-incr': .12,
  'mouth/mouth-angles-up': .09, 'mouth/mouth-cupidsbow-incr': .15,
  'mouth/mouth-scale-horiz-incr': .09,
  'eyebrows/eyebrows-angle-up': .1,
  'neck/neck-scale-vert-incr': .1, 'torso/measure-waist-circ-decr': .09,
  'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness': .32,
  'breast/female-young-averagemuscle-averageweight-averagecup-maxfirmness': .22
}
export const blink = {}
for (const s of ['l','r']) {
  blend['cheek/'+s+'-cheek-bones-incr'] = .27
  blend['cheek/'+s+'-cheek-volume-decr'] = .09
  blend['eyes/'+s+'-eye-corner2-up'] = .11
  blend['eyes/'+s+'-eye-scale-incr'] = .055
  for (const region of ['african','asian','caucasian']) {
    blink['expression/units/'+region+'/eye-'+(s==='l'?'left':'right')+'-closure'] = blend['macrodetails/'+region+'-female-young']
  }
}
