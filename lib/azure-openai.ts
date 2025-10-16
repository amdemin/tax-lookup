import { azure } from "@ai-sdk/azure"

/**
 * Creates an Azure OpenAI model instance configured with environment variables
 *
 * Required environment variables:
 * - AZURE_API_KEY: Your Azure OpenAI API key
 * - AZURE_OPENAI_ENDPOINT: Your Azure OpenAI endpoint URL (e.g., https://your-resource.openai.azure.com/)
 * - AZURE_OPENAI_API_VERSION: API version (optional, defaults to 2024-12-01-preview)
 */
export function createAzureModel(deploymentName = "gpt-4o") {
  console.log("[v0] Azure OpenAI Configuration Check:")
  console.log("[v0] - Has AZURE_API_KEY:", !!process.env.AZURE_API_KEY)
  console.log("[v0] - Has AZURE_OPENAI_ENDPOINT:", !!process.env.AZURE_OPENAI_ENDPOINT)
  console.log("[v0] - Has AZURE_OPENAI_DEPLOYMENT:", !!process.env.AZURE_OPENAI_DEPLOYMENT)
  console.log("[v0] - AZURE_OPENAI_API_VERSION:", process.env.AZURE_OPENAI_API_VERSION || "2024-12-01-preview")
  console.log("[v0] - Deployment Name:", deploymentName)

  if (!process.env.AZURE_API_KEY) {
    throw new Error("AZURE_API_KEY environment variable is required")
  }

  if (!process.env.AZURE_OPENAI_ENDPOINT) {
    throw new Error("AZURE_OPENAI_ENDPOINT environment variable is required")
  }

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT
  console.log("[v0] - Endpoint URL:", endpoint)

  const match = endpoint.match(/https?:\/\/([^.]+)\.openai\.azure\.com/)
  const resourceName = match ? match[1] : null

  console.log("[v0] - Extracted Resource Name:", resourceName)

  if (!resourceName) {
    throw new Error(
      "Could not extract resource name from AZURE_OPENAI_ENDPOINT. " +
        "Expected format: https://your-resource.openai.azure.com/",
    )
  }

  const config = {
    resourceName: resourceName,
    apiKey: process.env.AZURE_API_KEY.substring(0, 10) + "...", // Log partial key for debugging
    apiVersion: process.env.AZURE_OPENAI_API_VERSION || "2024-12-01-preview",
  }

  console.log("[v0] - Creating Azure model with config:", {
    ...config,
    apiKey: "[REDACTED]",
  })

  return azure(deploymentName, {
    resourceName: resourceName,
    apiKey: process.env.AZURE_API_KEY,
    apiVersion: process.env.AZURE_OPENAI_API_VERSION || "2024-12-01-preview",
  })
}
