import { outputSchema, systemPrompt } from '../server/intake';

console.log(systemPrompt);
console.log(JSON.stringify(outputSchema, null, 2));
