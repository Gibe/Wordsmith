import { backofficeFetch } from "./backoffice-auth.js";
import type {
  EditorGrammarCheckRequest,
  EditorGrammarCheckResult,
} from "./grammar-checker.types.js";

const editorCheckEndpoint = "/umbraco/wordsmith/api/v1/editor-check";

export async function checkEditorGrammar(
  request: EditorGrammarCheckRequest,
): Promise<EditorGrammarCheckResult> {
  const response = await backofficeFetch(editorCheckEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "The editor grammar check request failed.");
  }

  return (await response.json()) as EditorGrammarCheckResult;
}
