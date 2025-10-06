import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function checkForDuplicates() {
    console.log('Checking for duplicate GraphQL definitions...');
    
    const typedefsDir = join(__dirname, '../src/typedefs');
    const files = readdirSync(typedefsDir).filter(file => file.endsWith('.graphql'));
    
    const definedTypes = new Map<string, string[]>();
    const definedScalars = new Map<string, string[]>();
    const definedQueries = new Map<string, string[]>();
    const definedMutations = new Map<string, string[]>();
    
    let hasErrors = false;
    
    for (const file of files) {
        const content = readFileSync(join(typedefsDir, file), 'utf-8');
        const lines = content.split('\n');
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // Check for type definitions
            if (line.startsWith('type ') && !line.includes('extend')) {
                const typeName = line.split(' ')[1];
                if (!definedTypes.has(typeName)) {
                    definedTypes.set(typeName, []);
                }
                definedTypes.get(typeName)!.push(file);
            }
            
            // Check for scalar definitions
            if (line.startsWith('scalar ')) {
                const scalarName = line.split(' ')[1];
                if (!definedScalars.has(scalarName)) {
                    definedScalars.set(scalarName, []);
                }
                definedScalars.get(scalarName)!.push(file);
            }
        }
    }
    
    // Check for duplicates
    for (const [typeName, files] of definedTypes.entries()) {
        if (files.length > 1) {
            console.error(`Type "${typeName}" is defined in multiple files: ${files.join(', ')}`);
            hasErrors = true;
        }
    }
    
    for (const [scalarName, files] of definedScalars.entries()) {
        if (files.length > 1) {
            console.error(`Scalar "${scalarName}" is defined in multiple files: ${files.join(', ')}`);
            hasErrors = true;
        }
    }
    
    if (hasErrors) {
        console.error('\nFix suggestions:');
        console.error('1. Remove duplicate scalar definitions from individual schema files');
        console.error('2. Use "extend type Query" and "extend type Mutation" instead of "type Query" and "type Mutation"');
        console.error('3. Keep scalar definitions only in base.graphql');
        process.exit(1);
    }
    
    console.log(' No duplicate definitions found! ✅');
}

checkForDuplicates();