export type Manga = {
  id: string
  title: string
  cover: string
  score?: number
  volumes?: number
  chapters?: number
  year?: number

  genres?: string[]
  status?: "Reading" | "Completed" | "Plan to Read" | "Dropped"
}

export type MangaDetails = Manga & {
  description?: string

  alternativeTitles?: string[]

  authors?: {
    id: number
    name: string
  }[]

  tags?: {
    id: number
    name: string
    description?: string
    rank?: number
    isGeneralSpoiler?: boolean
    isMediaSpoiler?: boolean
  }[]

  banner: string
}
