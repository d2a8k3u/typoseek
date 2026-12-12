const { readFileSync } = require('node:fs');
const { createIndex, TyposeekError: CoreTyposeekError } = require('typoseek');
const { isTyposeekError, loadIndex, TyposeekError } = require('typoseek/serialize');

const commands = {
  search: ({ options, records, query }) => hitIds(indexOf(options, records).search(query)),
  serialize: ({ options, records }) => indexOf(options, records).toJSON(),
  load: ({ snapshot, query }) => hitIds(loadIndex(snapshot).search(query)),
  rejectLoad: ({ snapshot }) => loadRejection(snapshot),
};

function loadRejection(snapshot) {
  try {
    loadIndex(snapshot);
  } catch (error) {
    return {
      code: error.code,
      guarded: isTyposeekError(error),
      serializeClass: error instanceof TyposeekError,
      coreClass: error instanceof CoreTyposeekError,
    };
  }
  throw new Error('loadIndex accepted the snapshot');
}

function indexOf(options, records) {
  const index = createIndex(options);
  index.addAll(records);
  return index;
}

function hitIds(response) {
  return response.hits.map((hit) => hit.id);
}

const command = process.argv[2];
if (!Object.hasOwn(commands, command)) {
  throw new Error(`unknown command: ${command}`);
}
process.stdout.write(JSON.stringify(commands[command](JSON.parse(readFileSync(0, 'utf8')))));
