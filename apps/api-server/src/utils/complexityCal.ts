import {
    DocumentNode,
    OperationDefinitionNode,
    FieldNode,
    SelectionNode,
    Kind,
} from "graphql";
import { logger } from '@arunify/logger'

export function calculateQueryComplexity(
    document: DocumentNode,
    maxComplexity: number,
): number {
    let fieldCount = 0;
    const QuerycomplexityLogger = logger.child({ component: 'QueryComplexity', service: 'api-server', environment: process.env.NODE_ENV || 'development' });
    const countFields = (selections: readonly SelectionNode[]): void => {
        for (const selection of selections) {
            if (selection.kind === Kind.FIELD) {
                const fieldNode = selection as FieldNode;
                fieldCount++;

                // Add extra complexity for fields with arguments
                if (fieldNode.arguments && fieldNode.arguments.length > 0) {
                    fieldCount += fieldNode.arguments.length * 0.5; // Each argument adds 0.5 complexity
                }

                // Recursively count nested fields
                if (fieldNode.selectionSet) {
                    countFields(fieldNode.selectionSet.selections);
                }
            } else if (
                selection.kind === Kind.INLINE_FRAGMENT ||
                selection.kind === Kind.FRAGMENT_SPREAD
            ) {
                // Handle fragments
                if ("selectionSet" in selection && selection.selectionSet) {
                    countFields(selection.selectionSet.selections);
                }
            }
        }
    };

    // Process all operation definitions
    for (const definition of document.definitions) {
        if (definition.kind === Kind.OPERATION_DEFINITION) {
            const operationDef = definition as OperationDefinitionNode;
            if (operationDef.selectionSet) {
                countFields(operationDef.selectionSet.selections);
            }
        }
    }

    const totalComplexity = Math.ceil(fieldCount);

    if (totalComplexity > maxComplexity) {
        QuerycomplexityLogger.warn(
            "Query exceeds maximum allowed complexity",
            { totalComplexity, maxComplexity }
        );
        throw new Error(
            `Query is too complex: ${totalComplexity}. Maximum allowed is ${maxComplexity}`
        );
    }

    QuerycomplexityLogger.debug("Query complexity calculated", { totalComplexity });
    return totalComplexity;
}
