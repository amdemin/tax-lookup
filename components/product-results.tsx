"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Package, Tag, AlertCircle, Loader2, CheckCircle2, Save, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ProductResultsProps {
  searchQuery: string
  selectedJurisdiction: {
    name: string
    state: string
    county?: string
    taxRate: number
  }
}

interface Product {
  id: number
  name: string
  category: string
  description: string
  taxable: boolean | string
  taxRate: string
  exemptions: string[]
  specialRules: string[]
  affectedStates: string
  dataSource?: string
}

export function ProductResults({ searchQuery, selectedJurisdiction }: ProductResultsProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savingIds, setSavingIds] = useState<Set<number>>(new Set())
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set())
  const [savingAll, setSavingAll] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const fetchProducts = async () => {
      if (!searchQuery.trim()) return

      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/search-product?q=${encodeURIComponent(searchQuery)}&jurisdiction=${encodeURIComponent(selectedJurisdiction.name)}&state=${encodeURIComponent(selectedJurisdiction.state)}`,
        )

        if (!response.ok) {
          throw new Error("Failed to fetch product tax information")
        }

        const data = await response.json()
        setProducts(data.products || [])
      } catch (err) {
        console.error("[v0] Error fetching products:", err)
        setError("Unable to fetch product tax data. Please try again.")
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [searchQuery, selectedJurisdiction])

  const handleSaveProduct = async (product: Product) => {
    setSavingIds((prev) => new Set(prev).add(product.id))

    try {
      const response = await fetch("/api/save-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: product.name,
          category: product.category,
          city: selectedJurisdiction.name,
          state: selectedJurisdiction.state,
          taxRate: product.taxRate,
          rawDescription: product.description,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to save product")
      }

      setSavedIds((prev) => new Set(prev).add(product.id))
      toast({
        title: "Product saved",
        description: `${product.name} has been saved successfully.`,
      })
    } catch (err) {
      console.error("[v0] Error saving product:", err)
      toast({
        title: "Error",
        description: "Failed to save product. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSavingIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(product.id)
        return newSet
      })
    }
  }

  const handleSaveAll = async () => {
    setSavingAll(true)
    let successCount = 0
    let failCount = 0

    for (const product of products) {
      // Skip already saved products
      if (savedIds.has(product.id)) {
        continue
      }

      try {
        const response = await fetch("/api/save-product", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productName: product.name,
            category: product.category,
            city: selectedJurisdiction.name,
            state: selectedJurisdiction.state,
            taxRate: product.taxRate,
            rawDescription: product.description,
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to save product")
        }

        setSavedIds((prev) => new Set(prev).add(product.id))
        successCount++

        // Add a small delay between saves to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 500))
      } catch (err) {
        console.error(`[v0] Error saving product ${product.name}:`, err)
        failCount++
      }
    }

    setSavingAll(false)

    if (successCount > 0) {
      toast({
        title: "Products saved",
        description: `Successfully saved ${successCount} product${successCount > 1 ? "s" : ""}.${failCount > 0 ? ` ${failCount} failed.` : ""}`,
      })
    } else if (failCount > 0) {
      toast({
        title: "Error",
        description: `Failed to save ${failCount} product${failCount > 1 ? "s" : ""}.`,
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-lg text-muted-foreground">Searching product tax information...</span>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="pt-6">
          <p className="text-center text-destructive">{error}</p>
        </CardContent>
      </Card>
    )
  }

  if (products.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No product tax information found for "{searchQuery}" in {selectedJurisdiction.name},{" "}
            {selectedJurisdiction.state}. Try a different product name or category.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-bold text-foreground">
          Product Tax Results
          <span className="ml-3 text-base font-normal text-muted-foreground">
            ({products.length} {products.length === 1 ? "result" : "results"})
          </span>
        </h3>
        <Button onClick={handleSaveAll} disabled={savingAll || products.length === 0} size="lg">
          {savingAll ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving All...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save All
            </>
          )}
        </Button>
      </div>

      <div className="grid gap-6">
        {products.map((product) => (
          <Card key={product.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="h-5 w-5 text-primary" />
                    <CardTitle className="text-xl">{product.name}</CardTitle>
                    {product.dataSource && product.dataSource !== "estimated" ? (
                      <Badge variant="default" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Real Data
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Estimated
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    {product.category}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      product.taxable === true
                        ? "default"
                        : product.taxable === "Varies by State"
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {typeof product.taxable === "boolean" ? (product.taxable ? "Taxable" : "Exempt") : product.taxable}
                  </Badge>
                  <Button
                    size="sm"
                    variant={savedIds.has(product.id) ? "secondary" : "default"}
                    onClick={() => handleSaveProduct(product)}
                    disabled={savingIds.has(product.id) || savedIds.has(product.id)}
                  >
                    {savingIds.has(product.id) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : savedIds.has(product.id) ? (
                      <>
                        <Check className="h-4 w-4 mr-1" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-1" />
                        Save
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Description */}
                <p className="text-sm text-muted-foreground">{product.description}</p>

                {/* Tax Rate */}
                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      Tax Rate in {selectedJurisdiction.name}, {selectedJurisdiction.state}
                    </span>
                    <span className="text-lg font-semibold text-primary">{product.taxRate}</span>
                  </div>
                </div>

                {/* Exemptions */}
                {product.exemptions.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-foreground">Common Exemptions</h4>
                    <ul className="space-y-1">
                      {product.exemptions.map((exemption, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                          {exemption}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Special Rules */}
                {product.specialRules.length > 0 && (
                  <div>
                    <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                      <AlertCircle className="h-4 w-4" />
                      Special Rules & Considerations
                    </h4>
                    <ul className="space-y-1">
                      {product.specialRules.map((rule, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-muted-foreground flex-shrink-0" />
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Jurisdiction</span>
                      <span className="font-medium text-foreground">
                        {selectedJurisdiction.name}, {selectedJurisdiction.state}
                      </span>
                    </div>
                    {product.dataSource && product.dataSource !== "estimated" && (
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Source</span>
                        <a
                          href={product.dataSource}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          View Source
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
