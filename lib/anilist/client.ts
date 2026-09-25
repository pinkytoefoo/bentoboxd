const ANILIST_URL = "https://graphql.anilist.co"

export async function anilistRequest<
  TData,
  TVariables extends Record<string, unknown> = Record<string, unknown>
>(
  query: string,
  variables?: TVariables
): Promise<TData> {
  const response = await fetch(ANILIST_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables,
    }),
    next: {
      revalidate: 300,
    },
  });

  if (!response.ok) {
    throw new Error(`anilist request failed: ${response.status}`);
  }

  const json = await response.json();

  if (json.errors) {
    throw new Error(json.errors[0].message ?? "unkown anilist graphlq error");
  }

  return json.data;
}
