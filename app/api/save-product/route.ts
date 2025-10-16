import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { generateText } from "ai"
import { createAzureModel } from "@/lib/azure-openai"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    console.log("[v0] Save product request body:", body)
    const { productName, category, city, state, taxRate, rawDescription } = body

    if (!productName || !category || !city || !state || !taxRate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    let interpretedDescription = rawDescription || `${productName} in ${city}, ${state} - Tax Rate: ${taxRate}`

    const hasAzureConfig =
      process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_API_KEY && process.env.AZURE_OPENAI_DEPLOYMENT

    console.log("[v0] Save product - Azure config check:", hasAzureConfig)

    if (hasAzureConfig) {
      try {
        console.log("[v0] - Attempting to create Azure model for interpretation...")
        const model = createAzureModel("gpt-4o")
        console.log("[v0] - Azure model created successfully")

        const prompt = `Given this product tax information, create a concise, relevant description (max 150 characters) that summarizes the key tax details:

Product: ${productName}
Category: ${category}
Location: ${city}, ${state}
Tax Rate: ${taxRate}
Raw Info: ${rawDescription}

Provide only the description, no additional text.`

        console.log("[v0] - Sending interpretation prompt to Azure OpenAI")
        console.log("[v0] - Prompt length:", prompt.length)

        const result = await generateText({
          model,
          prompt,
          maxTokens: 100,
        })

        console.log("[v0] - Azure OpenAI interpretation response received")
        console.log("[v0] - Interpreted description:", result.text)

        interpretedDescription = result.text.trim()
      } catch (aiError: any) {
        console.error("[v0] - Error during AI interpretation:")
        console.error("[v0] - Error type:", aiError.constructor.name)
        console.error("[v0] - Error message:", aiError.message)
        console.error("[v0] - Error stack:", aiError.stack)

        if (aiError.response) {
          console.error("[v0] - Error response status:", aiError.response.status)
          console.error("[v0] - Error response data:", JSON.stringify(aiError.response.data))
        }

        if (aiError.cause) {
          console.error("[v0] - Error cause:", aiError.cause)
        }

        console.log("[v0] - Using fallback description")
      }
    }

    console.log("[v0] - Saving to Supabase with description:", interpretedDescription)

    const supabase = await createClient()

    const { data, error } = await supabase.from("saved_products").insert({
      product_name: productName,
      category,
      city,
      state,
      tax_rate: taxRate,
      description: interpretedDescription,
    })

    if (error) {
      console.error("[v0] Supabase error:", error)
      return NextResponse.json({ error: "Failed to save product to database" }, { status: 500 })
    }

    console.log("[v0] Product saved successfully")
    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("[v0] Error in save-product API:", error.message || error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error.message,
      },
      { status: 500 },
    )
  }
}
