export const POPULAR_MANGA_QUERY = `
  query PopularManga($page: Int!, $perPage: Int!) {
    Page(page: $page, perPage: $perPage) {
      media(
        sort: POPULARITY_DESC
        type: MANGA
        isAdult: false
      ) {
        id

        title {
          romaji
          english
        }

        trending
        popularity

        coverImage {
          large
        }

        startDate {
          year
        }

        averageScore
        chapters
        volumes
      }
    }
  }
`

export const TRENDING_MANGA_QUERY = `
  query PopularManga($page: Int!, $perPage: Int!) {
    Page(page: $page, perPage: $perPage) {
      media(
        sort: TRENDING_DESC
        type: MANGA
        isAdult: false
      ) {
        id

        title {
          romaji
          english
        }

        trending
        popularity

        coverImage {
          large
        }

        startDate {
          year
        }

        averageScore
        chapters
        volumes
      }
    }
  }
`

export const SEARCH_MANGA_QUERY = `
  query SearchManga(
    $search: String!
    $page: Int!
    $perPage: Int!
  ) {
    Page(page: $page, perPage: $perPage) {
      media(
        search: $search
        type: MANGA
        isAdult: false
      ) {
        id

        title {
          romaji
          english
        }

        coverImage {
          large
        }

        averageScore
        chapters
        volumes
      }
    }
  }
`

export const MANGA_QUERY = `
  query Manga($id: Int) {
    Media(
      id: $id
      type: MANGA
    ) {
      id

      title {
        romaji
        english
        native
      }

      description

      coverImage {
        large
        extraLarge
      }

      averageScore
      popularity
      trending

      volumes
      chapters

      status

      startDate {
        year
        month
        day
      }

      endDate {
        year
        month
        day
      }

      genres

      synonyms

      tags {
        id
        name
        description
        rank
        isGeneralSpoiler
        isMediaSpoiler
      }

      bannerImage
    }
  }
`
