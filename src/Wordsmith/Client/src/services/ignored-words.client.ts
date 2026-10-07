import { backofficeFetch } from "./backoffice-auth.js";
import type { IgnoredWords } from "./grammar-checker.types.js";

const ignoredWordsEndpoint = "/umbraco/wordsmith/api/v1/ignored-words";

async function readIgnoredWords(response: Response, failureMessage: string): Promise<IgnoredWords> {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || failureMessage);
  }

  return (await response.json()) as IgnoredWords;
}

export async function getIgnoredWords(): Promise<IgnoredWords> {
  const response = await backofficeFetch(ignoredWordsEndpoint, { method: "GET" });
  return readIgnoredWords(response, "The ignored words could not be loaded.");
}

export async function addIgnoredWord(word: string): Promise<IgnoredWords> {
  const response = await backofficeFetch(ignoredWordsEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word }),
  });
  return readIgnoredWords(response, "The word could not be added to the ignore list.");
}

export async function removeIgnoredWord(word: string): Promise<IgnoredWords> {
  const response = await backofficeFetch(`${ignoredWordsEndpoint}?word=${encodeURIComponent(word)}`, {
    method: "DELETE",
  });
  return readIgnoredWords(response, "The word could not be removed from the ignore list.");
}
