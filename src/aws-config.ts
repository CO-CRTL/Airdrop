import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

// Import the generated outputs from Amplify Gen 2
import outputs from '../amplify_outputs.json';

// Configure Amplify with the generated outputs
Amplify.configure(outputs);

// Generate the data client for Amplify Gen 2
export const client = generateClient<Schema>();

export default outputs;
