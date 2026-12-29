#!/usr/bin/env node

// Type-check every ShExJ test schema against the published TypeScript types.
//
//   bin/checkShExJTypes.js    check schemas/*.json against @types/shexj
//
// @types/shexj is one more hand-kept description of ShExJ, next to
// doc/ShExJ.jsg, and it lives in another repository (DefinitelyTyped), so
// nothing there can test it against this corpus. This does: each schemas/X.json
// is wrapped as `const schema: Schema = {…}` and handed to tsc. Wrapping is the
// point -- importing the JSON would widen "type": "Schema" to string and check
// nothing.
//
// A pass means the types accept everything the corpus contains. It cannot mean
// more: cardinalities and terminals ({2,}, IRIREF, INTEGER) are beyond a type
// system, and what no schema exercises is not tested. MUST_REJECT below covers
// a little of the other direction.
//
// This replaces `test-ts`, which sat in `npm test` from 2022 to 2026 calling a
// bin/makeTsTests.sh that was never committed.
//
// The gate. When ShExJ gains something, the schemas that use it are rejected
// by the published types until a DefinitelyTyped PR merges and publishes, a
// day or two later, and nothing can notify this repo when it does. Rather than
// leave CI red for that long, list those schemas in AHEAD with the newest
// @types/shexj that does NOT accept them. They are then expected to fail for
// as long as that version or an older one is installed, and required to pass
// as soon as a newer one is -- which first happens in Dependabot's PR bumping
// @types/shexj, so that PR merges itself if the new types are right and goes
// red if they are not.
//
// exit 0 if every schema does what is expected of it, 1 otherwise.

'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');

// Schemas that use something the published types do not have yet:
//   stem of schemas/<stem>.json -> newest @types/shexj known not to accept it
// The failure message for a new schema prints the line to paste here. Add the
// DefinitelyTyped PR as a comment. An entry does nothing once a newer version
// is installed; this script says when one can be deleted.
const AHEAD = {
  // 'newFeature': '2.1.7',  // https://github.com/DefinitelyTyped/DefinitelyTyped/pull/NNNNN

  // RDF 1.2: triple terms
  '1NOTtripleTerm': '2.1.7',
  '1tripleTerm': '2.1.7',
  '1tripleTerm3NC': '2.1.7',
  '1tripleTermANDNOT': '2.1.7',
  '1tripleTermAnnotCode': '2.1.7',
  '1tripleTermBnodeCoref': '2.1.7',
  '1tripleTermCard2': '2.1.7',
  '1tripleTermCardStar': '2.1.7',
  '1tripleTermCircular': '2.1.7',
  '1tripleTermClosed': '2.1.7',
  '1tripleTermExtra1': '2.1.7',
  '1tripleTermInverse': '2.1.7',
  '1tripleTermKeywordLowercase': '2.1.7',
  '1tripleTermKeyworddot': '2.1.7',
  '1tripleTermNested': '2.1.7',
  '1tripleTermNested3': '2.1.7',
  '1tripleTermOR': '2.1.7',
  '1tripleTermObjectAND': '2.1.7',
  '1tripleTermObjectBNODE': '2.1.7',
  '1tripleTermObjectIRI': '2.1.7',
  '1tripleTermObjectLITERAL': '2.1.7',
  '1tripleTermObjectNOT': '2.1.7',
  '1tripleTermObjectOR': '2.1.7',
  '1tripleTermObjectRef': '2.1.7',
  '1tripleTermObjectShape': '2.1.7',
  '1tripleTermObjectdatatype': '2.1.7',
  '1tripleTermObjectdatatypeMininclusiveINTEGER': '2.1.7',
  '1tripleTermObjectdatatypeNotValue': '2.1.7',
  '1tripleTermObjectvs': '2.1.7',
  '1tripleTermPredicate': '2.1.7',
  '1tripleTermPredicateA': '2.1.7',
  '1tripleTermPredicateKeyword': '2.1.7',
  '1tripleTermPredicatePNAME': '2.1.7',
  '1tripleTermPredicatedotMinusiri': '2.1.7',
  '1tripleTermPredicateiriStem': '2.1.7',
  '1tripleTermPredicateiriStemMinusiri': '2.1.7',
  '1tripleTermPredicatevs': '2.1.7',
  '1tripleTermRecursive': '2.1.7',
  '1tripleTermSubjectBNODE': '2.1.7',
  '1tripleTermSubjectIRI': '2.1.7',
  '1tripleTermSubjectObjectRef': '2.1.7',
  '1tripleTermSubjectRef': '2.1.7',
  '1tripleTermSubjectRefIRI': '2.1.7',
  '1tripleTermSubjectvs': '2.1.7',
  '1tripleTermdot': '2.1.7',
  '1val1tripleTerm': '2.1.7',
  '1val1tripleTermA': '2.1.7',
  '1val1tripleTermCardPlus': '2.1.7',
  '1val1tripleTermINTEGER': '2.1.7',
  '1val1tripleTermLANGTAG': '2.1.7',
  '1val1tripleTermLANG_DIR': '2.1.7',
  '1val1tripleTermNested': '2.1.7',
  '1val2tripleTermiri': '2.1.7',
  '2tripleTermPredicates': '2.1.7',
  'focustripleTerm-via-ref': '2.1.7',
  'starttripleTermRef': '2.1.7',

  // RDF 1.2: reifiers
  '1card2ReifierCardPlus': '2.1.7',
  '1cardStarReifier': '2.1.7',
  '1dot2Reifier': '2.1.7',
  '1dot2ReifierOverlap': '2.1.7',
  '1dot3ReifierOverlap': '2.1.7',
  '1dotReifier': '2.1.7',
  '1dotReifierAND': '2.1.7',
  '1dotReifierAnnot': '2.1.7',
  '1dotReifierAnnotCode': '2.1.7',
  '1dotReifierCard0': '2.1.7',
  '1dotReifierCard12': '2.1.7',
  '1dotReifierCard2': '2.1.7',
  '1dotReifierCard2Star': '2.1.7',
  '1dotReifierCardOpt': '2.1.7',
  '1dotReifierCardPlus': '2.1.7',
  '1dotReifierCardStar': '2.1.7',
  '1dotReifierClosed': '2.1.7',
  '1dotReifierClosedReifier': '2.1.7',
  '1dotReifierExtends1': '2.1.7',
  '1dotReifierExtendsReifier': '2.1.7',
  '1dotReifierExtra1': '2.1.7',
  '1dotReifierIMPORTRef': '2.1.7',
  '1dotReifierIRI': '2.1.7',
  '1dotReifierIRIANDShape': '2.1.7',
  '1dotReifierIRIShape': '2.1.7',
  '1dotReifierInclude': '2.1.7',
  '1dotReifierNOT': '2.1.7',
  '1dotReifierNested': '2.1.7',
  '1dotReifierOR': '2.1.7',
  '1dotReifierOneOfCard': '2.1.7',
  '1dotReifierOthers': '2.1.7',
  '1dotReifierRecursive': '2.1.7',
  '1dotReifierRef': '2.1.7',
  '1dotReifierRefExtended': '2.1.7',
  '1dotReifierReifiedTripleTerm': '2.1.7',
  '1dotReifierShape': '2.1.7',
  '1dotReifierShared': '2.1.7',
  '1dotReifierTE': '2.1.7',
  '1dotReifierTE2Each': '2.1.7',
  '1dotReifierTEA': '2.1.7',
  '1dotReifierTEinverse': '2.1.7',
  '1dotReifierTEopen1Orclose': '2.1.7',
  '1dotReifierdot': '2.1.7',
  '1dotReifiervs': '2.1.7',
  '1inversedotReifier': '2.1.7',
  '1literalReifier': '2.1.7',
  '1reifiedTriple': '2.1.7',
  '1reifiedTripleExpanded': '2.1.7',
  '1reifiedTripleRecursive': '2.1.7',
  '1reifiedTripleReifierClosed': '2.1.7',
  '1reifiedTripleReifierClosedReifies': '2.1.7',
  '1reifiedTripleReifierIRI': '2.1.7',
  '1reifiedTripleReifierRef': '2.1.7',
  '1reifiedTripleReifierShape': '2.1.7',
  '1reifiedTripleReifierdot': '2.1.7',
  '1reifiedTripleSubjectSpace': '2.1.7',
  '1reifies': '2.1.7',
  '1reifiesCardPlus': '2.1.7',
  '1tripleTermInverseReifies': '2.1.7',
  '1tripleTermReifier': '2.1.7',
  '1vsReifier': '2.1.7',
  '2dotReifierOther': '2.1.7',
  '2dotReifierRepeated': '2.1.7',

  // RDF 1.2: non-asserted triples
  '0ClosedNONASSERTED': '2.1.7',
  '1dot1wildcardNONASSERTED': '2.1.7',
  '1dotASSERTEDOpt': '2.1.7',
  '1dotASSERTEDOptCardStar': '2.1.7',
  '1dotASSERTEDOptExpanded': '2.1.7',
  '1dotClosedALL': '2.1.7',
  '1dotClosedClosedNONASSERTED': '2.1.7',
  '1dotClosedNONASSERTED': '2.1.7',
  '1dotClosedNONASSERTEDExtraNONASSERTED1': '2.1.7',
  '1dotClosedNONASSERTEDExtraNONASSERTED2': '2.1.7',
  '1dotExtendsExtraNONASSERTED1': '2.1.7',
  '1dotExtraNONASSERTED1Extends1': '2.1.7',
  '1dotNONASSERTED': '2.1.7',
  '1dotNONASSERTED1wildcard': '2.1.7',
  '1dotNONASSERTEDCard0': '2.1.7',
  '1dotNONASSERTEDCardStar': '2.1.7',
  '1dotNONASSERTEDClosedNONASSERTED': '2.1.7',
  '1dotNONASSERTEDExtends1': '2.1.7',
  '1dotNONASSERTEDExtra1': '2.1.7',
  '1dotNONASSERTEDExtra1ExtraNONASSERTED1': '2.1.7',
  '1dotNONASSERTEDExtraNONASSERTED1': '2.1.7',
  '1dotNONASSERTEDExtraNONASSERTED2': '2.1.7',
  '1dotNONASSERTEDLowercase': '2.1.7',
  '1dotNONASSERTEDRef': '2.1.7',
  '1dotNONASSERTEDRefExtra1': '2.1.7',
  '1dotNONASSERTEDReifier': '2.1.7',
  '1dotNONASSERTEDReifierCardStar': '2.1.7',
  '1dotNONASSERTEDReifierExtraNONASSERTED1': '2.1.7',
  '1dotNONASSERTEDvs': '2.1.7',
  '1dotReifierNONASSERTEDTE': '2.1.7',
  '1inversedotASSERTEDOpt': '2.1.7',
  '1inversedotNONASSERTED': '2.1.7',
  '1inversedotNONASSERTEDClosed': '2.1.7',
  '1reifiedTripleASSERTED': '2.1.7',
  '1reifiedTripleNONASSERTED': '2.1.7',
  '1tripleTermASSERTED': '2.1.7',
  '1tripleTermKeywordASSERTED': '2.1.7',
  '1tripleTermNONASSERTED': '2.1.7',
  '1tripleTermNestedASSERTED': '2.1.7',
  '1wildcardNONASSERTED': '2.1.7',
  '1wildcardNONASSERTEDCard0': '2.1.7',
  '1wildcardNONASSERTEDClosedNONASSERTED': '2.1.7',
  '1wildcardNONASSERTEDExtraNONASSERTED1': '2.1.7',
  '1wildcardNONASSERTEDReifier': '2.1.7',
  '2dotNONASSERTED': '2.1.7',
  '2dotNONASSERTEDExtra1': '2.1.7',
  '2dotNONASSERTEDExtraASSERTEDOpt1': '2.1.7',
  '2dotNONASSERTEDExtraNONASSERTED1': '2.1.7',

  // RDF 1.2: base direction
  '1tripleTermObjectlanguageDirection': '2.1.7',
  '1val1dotMinuslanguageDirection': '2.1.7',
  '1val1emptylanguageStemDirection': '2.1.7',
  '1val1emptylanguageStemDirectionMinuslanguage': '2.1.7',
  '1val1languageDirection': '2.1.7',
  '1val1languageStemDirection': '2.1.7',
  '1val1languageStemMinusemptylanguageStemDirection': '2.1.7',
  '1val1languageStemMinuslanguageDirection': '2.1.7',
  '1val1languageStemMinuslanguageStemDirection': '2.1.7',
  '1val1literalLANG_DIR': '2.1.7',
  '1val1literalLONG2LANG_DIR': '2.1.7',

  // RDF 1.2: EXTENDS and inverse
  '1dotASSERTEDOptExtends1': '2.1.7',
  '1dotClosedALLExtended': '2.1.7',
  '1dotNONASSERTEDExtendsClosedNONASSERTED': '2.1.7',
  '1dotNONASSERTEDExtendswildcard': '2.1.7',
  '1dotReifierExtends2ANDReifier': '2.1.7',
  '1dotReifierExtendsANDReifier': '2.1.7',
  '1dotReifierExtendsDiamond': '2.1.7',
  '1dotReifierInlineExtends': '2.1.7',
  '1dotReifierRefAbstract2': '2.1.7',
  '1inversedotASSERTEDOptCardStarReifier': '2.1.7',
  '1inversedotCardStarReifier': '2.1.7',
  '1inversedotClosedALL': '2.1.7',
  '1inversedotNONASSERTEDCard0': '2.1.7',
  '1inversedotNONASSERTEDExtra1': '2.1.7',
  '1inversedotNONASSERTEDExtraNONASSERTED1': '2.1.7',
  '1inversedotNONASSERTEDReifier': '2.1.7',
  '1inversedotReifierCard2': '2.1.7',
  '1inversedotReifierExtends1': '2.1.7',
  '1inversedotReifierExtra1': '2.1.7',
  '1inversedotReifierRefExtended': '2.1.7',
  '1inversedotReifierTEinverse': '2.1.7',
  '1inversetripleTerm': '2.1.7',
  '1reifiedTripleExtended': '2.1.7',
  '1reifiedTripleObjectSelf': '2.1.7',
  '1tripleTermASSERTEDInverseReifies': '2.1.7',
  '1tripleTermExtends1': '2.1.7',
  '1tripleTermInverseCard2': '2.1.7',
  '1tripleTermInverseNONASSERTED': '2.1.7',
  '1tripleTermSubjectRefAbstract': '2.1.7',
  '1tripleTermSubjectRefExtended': '2.1.7',
  '1tripleTermSubjectShapeinverse': '2.1.7',
  '1val1languageDirectionExtends': '2.1.7',
  '1wildcardNONASSERTEDExtendsANDwildcard': '2.1.7',
  '1wildcardNONASSERTEDExtendsdot': '2.1.7',
  '2dotNONASSERTEDExtends': '2.1.7',
  '2dotinverseNONASSERTED': '2.1.7',
  '2dotinverseReifier': '2.1.7',
  '2inversedotNONASSERTEDExtends': '2.1.7',
  '2wildcardNONASSERTEDExtends': '2.1.7',

  // RDF 1.2: annotations and shape maps
  '1dotAnnotLANG_DIR': '2.1.7',
  '1dotAnnottripleTerm': '2.1.7',
  '1dotAnnottripleTermNested': '2.1.7',
  '1dotAnnottripleTermPNAME': '2.1.7',
  'focustripleTerm': '2.1.7',
  'focustripleTermAnnotCode': '2.1.7',
  'focustripleTermInverse': '2.1.7',
  'focusvslanguageDirection': '2.1.7',
};

// Documents the types must reject, each wrong in exactly one way. The first
// two were accepted by ShExJ.jsg, and so disagreed with the types, until
// 2026-10; they also show that tsc is really checking something.
const MUST_REJECT = {
  'a Shape with "abstract" (it belongs to ShapeDecl)': shapeExpr(
    {type: 'Shape', abstract: true}),
  'an IriStemRange without "exclusions" (that is an IriStem)': shapeExpr(
    {type: 'NodeConstraint', values: [{type: 'IriStemRange', stem: 'http://a.example/'}]}),
  'a ShapeDecl without "id"': {
    type: 'Schema', shapes: [{type: 'ShapeDecl', shapeExpr: {type: 'Shape'}}]},
};

function shapeExpr(shapeExpr) {
  return {type: 'Schema', shapes: [{type: 'ShapeDecl', id: 'http://a.example/S', shapeExpr}]};
}

const ROOT = path.join(__dirname, '..');
const SCHEMAS = path.join(ROOT, 'schemas');
const TYPES = path.join(ROOT, 'node_modules', '@types', 'shexj');
const TSC = path.join(ROOT, 'node_modules', '.bin', 'tsc');
const NOT_SCHEMAS = ['coverage.json', 'representationTests.json'];

const cmp = (a, b) => {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

// -> Map(file name without .ts -> first error tsc reported in it)
function typeCheck(sources) {
  // Outside the checkout, so a crash leaves nothing behind for git to see.
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'shexj-types-'));
  try {
    for (const [name, json] of sources)
      // No newline before the JSON, so tsc's line numbers are the file's.
      fs.writeFileSync(path.join(dir, name + '.ts'),
        `import type {Schema} from "shexj"; export const schema: Schema = ${json.trimEnd()};\n`);
    fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
      compilerOptions: {
        strict: true, noEmit: true, module: 'node16', types: [],
        paths: {shexj: [path.join(TYPES, 'index.d.ts')]},
      },
      include: ['*.ts'],
    }));

    const run = spawnSync(TSC, ['-p', dir, '--pretty', 'false'], {cwd: dir, encoding: 'utf8'});
    if (run.error) throw run.error;
    const errors = new Map();
    let stray = '';
    for (const line of (run.stdout + run.stderr).split('\n')) {
      const m = line.match(/^(?:\S*\/)?([sr]\d+)\.ts\((\d+),\d+\): error TS\d+: (.*)$/);
      if (m) { if (!errors.has(m[1])) errors.set(m[1], {line: +m[2], text: m[3]}); }
      else if (/^\S/.test(line)) stray += line + '\n';  // continuation lines are indented
    }
    // Anything tsc said that is not about one of our files is tsc itself failing.
    if (stray || (run.status !== 0 && !errors.size))
      throw Error(`tsc exited ${run.status}:\n${stray || '(no output)'}`);
    return errors;
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

function main() {
  if (!fs.existsSync(TSC) || !fs.existsSync(TYPES))
    throw Error('typescript and @types/shexj are not installed; run `npm ci`');
  const installed = require(path.join(TYPES, 'package.json')).version;
  const types = `@types/shexj ${installed}`;

  const stems = fs.readdirSync(SCHEMAS)
    .filter(f => f.endsWith('.json') && !NOT_SCHEMAS.includes(f))
    .map(f => f.slice(0, -'.json'.length)).sort();
  const rejects = Object.keys(MUST_REJECT);

  const errors = typeCheck([
    ...stems.map((stem, i) => ['s' + i, fs.readFileSync(path.join(SCHEMAS, stem + '.json'), 'utf8')]),
    ...rejects.map((what, i) => ['r' + i, JSON.stringify(MUST_REJECT[what], null, 2)]),
  ]);

  const problems = [], paste = [], waiting = [], spent = [];
  stems.forEach((stem, i) => {
    const error = errors.get('s' + i);
    const file = `schemas/${stem}.json`;
    const gate = AHEAD[stem];
    if (gate !== undefined && cmp(installed, gate) <= 0) {
      if (error) waiting.push(stem);
      else problems.push(`${file}: AHEAD says ${gate} does not accept this, but ${types} does; delete the entry`);
    } else if (error) {
      problems.push(gate === undefined
        ? `${file}:${error.line}: not accepted by ${types}: ${error.text}`
        : `${file}:${error.line}: AHEAD expected a release after ${gate} to accept this, but ${types} does not: ${error.text}`);
      paste.push(`  '${stem}': '${installed}',`);
    } else if (gate !== undefined) {
      spent.push(stem);
    }
  });
  rejects.forEach((what, i) => {
    if (!errors.has('r' + i))
      problems.push(`${types} accepts ${what}; it and doc/ShExJ.jsg now disagree`);
  });
  for (const [stem, gate] of Object.entries(AHEAD)) {
    if (!stems.includes(stem)) problems.push(`AHEAD lists '${stem}', but there is no schemas/${stem}.json`);
    if (!/^\d+\.\d+\.\d+$/.test(gate)) problems.push(`AHEAD['${stem}'] is '${gate}', not a version like '${installed}'`);
  }

  if (waiting.length)
    console.error(`waiting on a release of @types/shexj that accepts: ${waiting.join(', ')}`);
  if (spent.length)
    console.error(`AHEAD entries that ${types} has caught up with and can be deleted: ${spent.join(', ')}`);
  if (!problems.length) {
    console.error(`schemas: ${stems.length - waiting.length} of ${stems.length} type-check against ${types}` +
      (waiting.length ? `; ${waiting.length} expected not to` : ''));
    return 0;
  }

  const SHOW = 20;
  problems.slice(0, SHOW).forEach(p => console.error(p));
  if (problems.length > SHOW) console.error(`… and ${problems.length - SHOW} more`);
  console.error(`\n${problems.length} problem(s).`);
  if (paste.length) {
    console.error('If these schemas are right and the types are behind, change the types in');
    console.error('DefinitelyTyped (types/shexj) and, until that is published, add to AHEAD in');
    console.error('bin/checkShExJTypes.js:');
    paste.forEach(p => console.error(p));
  }
  console.error('See .claude/skills/shextest-shexj-types/SKILL.md.');
  return 1;
}

try {
  process.exit(main());
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
