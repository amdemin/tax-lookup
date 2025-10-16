import { type NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { createAzureModel } from "@/lib/azure-openai"

// Simple in-memory cache
const cache = new Map<string, { data: any; timestamp: number }>()
const CACHE_DURATION = 1000 * 60 * 60 // 1 hour

// Helper function to add delay between API calls
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function stripHtmlTags(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim()
}

async function cleanupDescription(rawDescription: string): Promise<string> {
  const hasAzureConfig =
    process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_API_KEY && process.env.AZURE_OPENAI_DEPLOYMENT

  console.log("[v0] cleanupDescription called")
  console.log("[v0] - Has Azure config:", hasAzureConfig)
  console.log("[v0] - Raw description length:", rawDescription.length)
  console.log("[v0] - Raw description preview:", rawDescription.substring(0, 100))

  if (!hasAzureConfig) {
    console.log("[v0] - Skipping AI cleanup, using HTML stripping")
    return stripHtmlTags(rawDescription)
  }

  try {
    console.log("[v0] - Attempting to create Azure model...")
    const model = createAzureModel()
    console.log("[v0] - Azure model created successfully")

    const prompt = `Clean up this text by removing all HTML tags and formatting it as a clear, readable sentence. Keep the key information about tax rates and rules, but make it natural and professional. Do not add any extra information, just clean up what's provided:\n\n${rawDescription}`

    console.log("[v0] - Sending prompt to Azure OpenAI (length:", prompt.length, ")")
    console.log("[v0] - Prompt preview:", prompt.substring(0, 150))

    const { text } = await generateText({
      model,
      prompt,
      maxTokens: 200,
    })

    console.log("[v0] - Azure OpenAI response received")
    console.log("[v0] - Response text length:", text.length)
    console.log("[v0] - Response text:", text.substring(0, 200))

    return text.trim()
  } catch (error: any) {
    console.error("[v0] - Error in cleanupDescription:")
    console.error("[v0] - Error type:", error.constructor.name)
    console.error("[v0] - Error message:", error.message)
    console.error("[v0] - Error stack:", error.stack)

    if (error.response) {
      console.error("[v0] - Error response status:", error.response.status)
      console.error("[v0] - Error response data:", JSON.stringify(error.response.data))
    }

    if (error.cause) {
      console.error("[v0] - Error cause:", error.cause)
    }

    console.log("[v0] - Falling back to HTML tag stripping")
    return stripHtmlTags(rawDescription)
  }
}

async function searchProductInfo(
  productQuery: string,
  jurisdiction: string,
  state: string,
): Promise<{
  name: string
  category: string
  description: string
  taxable: boolean
  taxRate: string
  exemptions: string[]
  specialRules: string[]
  source?: string
} | null> {
  const cacheKey = `product:${productQuery}:${jurisdiction}:${state}`

  // Check cache first
  const cached = cache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log("[v0] Using cached product info for:", cacheKey)
    return cached.data
  }

  const apiKey = process.env.BRAVE_SEARCH_API_KEY

  if (!apiKey) {
    console.log("[v0] No Brave API key, returning null")
    return null
  }

  try {
    const searchQuery = `tax rate for ${productQuery} in ${jurisdiction} ${state}`
    console.log("[v0] Searching Brave for:", searchQuery)

    const response = await fetch(
      `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(searchQuery)}&count=5`,
      {
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip",
          "X-Subscription-Token": apiKey,
        },
      },
    )

    if (response.status === 429) {
      console.log("[v0] Rate limited by Brave API for product search")
      return null
    }

    if (!response.ok) {
      console.log("[v0] Brave API error for product search:", response.status)
      return null
    }

    const data = await response.json()

    if (data.web?.results && data.web.results.length > 0) {
      const results = data.web.results

      let description = ""
      let category = ""
      let taxable = true
      let taxRate = "Standard Rate"
      const exemptions: string[] = []
      const specialRules: string[] = []

      for (const result of results) {
        const text = `${result.title} ${result.description}`.toLowerCase()

        // Extract category from search results
        if (!category && result.title) {
          category = result.title.split(/[-–|]/)[0].trim()
        }

        // Extract tax rate percentage from text
        const rateMatch = text.match(/(\d+(?:\.\d+)?)\s*%/)
        if (rateMatch && taxRate === "Standard Rate") {
          taxRate = `${rateMatch[1]}%`
        }

        if (
          text.includes("exempt") ||
          text.includes("not taxable") ||
          text.includes("tax-free") ||
          text.includes("no tax")
        ) {
          taxable = false
          if (result.description) {
            const cleanedExemption = stripHtmlTags(result.description.substring(0, 150))
            exemptions.push(cleanedExemption)
          }
        }

        if (
          text.includes("excise") ||
          text.includes("additional") ||
          text.includes("special") ||
          text.includes("higher rate")
        ) {
          if (result.description) {
            const cleanedRule = stripHtmlTags(result.description.substring(0, 150))
            specialRules.push(cleanedRule)
          }
        }

        // Get description from most relevant result
        if (!description && result.description) {
          description = result.description.substring(0, 250)
        }
      }

      const cleanedDescription = description
        ? await cleanupDescription(description)
        : `Tax information for ${productQuery} in ${jurisdiction}, ${state}`

      const productInfo = {
        name: productQuery,
        category: category || productQuery,
        description: cleanedDescription,
        taxable,
        taxRate,
        exemptions: exemptions.length > 0 ? exemptions : ["Check with local tax authority for specific exemptions"],
        specialRules: specialRules.length > 0 ? specialRules : ["Standard tax rules apply"],
        source: results[0].url,
      }

      // Cache the result
      cache.set(cacheKey, { data: productInfo, timestamp: Date.now() })

      return productInfo
    }

    return null
  } catch (error) {
    console.error("[v0] Error searching product info:", error)
    return null
  }
}

function createFallbackProduct(productQuery: string, jurisdiction: string, state: string): any {
  return {
    name: productQuery,
    category: productQuery,
    description: `Tax information for ${productQuery} in ${jurisdiction}, ${state}. Please verify with local tax authority.`,
    taxable: true,
    taxRate: "Standard Rate",
    exemptions: ["Exemption information not available - please verify with local tax authority"],
    specialRules: ["Please consult local tax regulations for specific rules"],
    dataSource: "estimated",
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get("q")
  const jurisdiction = searchParams.get("jurisdiction")
  const state = searchParams.get("state")

  if (!query || !jurisdiction || !state) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
  }

  try {
    const productQueries = query
      .split(/[\n,]+/) // Split by one or more newlines or commas
      .map((p) => p.trim())
      .filter((p) => p.length > 0)

    console.log(`[v0] Searching for ${productQueries.length} products:`, productQueries)

    const products = []

    for (let i = 0; i < productQueries.length; i++) {
      const productQuery = productQueries[i]

      // Add delay between requests (except for the first one)
      if (i > 0) {
        await delay(1200) // 1.2 seconds between requests
      }

      const productInfo = await searchProductInfo(productQuery, jurisdiction, state)

      if (productInfo) {
        products.push({
          id: i + 1,
          ...productInfo,
          affectedStates: state,
          dataSource: productInfo.source ? "real" : "estimated",
        })
      } else {
        products.push({
          id: i + 1,
          ...createFallbackProduct(productQuery, jurisdiction, state),
          affectedStates: state,
        })
      }
    }

    console.log(`[v0] Returning ${products.length} product results`)
    return NextResponse.json({ products })
  } catch (error) {
    console.error("[v0] Error in search-product API:", error)
    return NextResponse.json({ error: "Failed to search products" }, { status: 500 })
  }
}
