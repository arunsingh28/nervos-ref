import { loadFilesSync } from "@graphql-tools/load-files";
import { mergeTypeDefs } from '@graphql-tools/merge';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);


// Load all GraphQL files from the typedefs directory
const typeDefsArray = loadFilesSync(
  join(__dirname, '*.graphql'),
  { extensions: ['graphql'], recursive: true }
);

export const typeDefs = mergeTypeDefs(typeDefsArray,{
  useSchemaDefinition: false,
  forceSchemaDefinition: false,
  sort: true,
  reverseDirectives: false
});

export default typeDefs;