"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Package, MapPin, Trash2, Loader2 } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface SavedProduct {
  id: string
  product_name: string
  category: string
  city: string
  state: string
  tax_rate: string
  description: string
  created_at: string
}

export default function SavedProductsPage() {
  const [products, setProducts] = useState<SavedProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())
  const { toast } = useToast()

  useEffect(() => {
    fetchSavedProducts()
  }, [])

  const fetchSavedProducts = async () => {
    try {
      const response = await fetch("/api/saved-products")
      if (!response.ok) throw new Error("Failed to fetch saved products")

      const data = await response.json()
      setProducts(data.products || [])
    } catch (error) {
      console.error("[v0] Error fetching saved products:", error)
      toast({
        title: "Error",
        description: "Failed to load saved products.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletingIds((prev) => new Set(prev).add(id))

    try {
      const response = await fetch(`/api/saved-products?id=${id}`, {
        method: "DELETE",
      })

      if (!response.ok) throw new Error("Failed to delete product")

      setProducts((prev) => prev.filter((p) => p.id !== id))
      toast({
        title: "Product deleted",
        description: "The product has been removed from your saved list.",
      })
    } catch (error) {
      console.error("[v0] Error deleting product:", error)
      toast({
        title: "Error",
        description: "Failed to delete product.",
        variant: "destructive",
      })
    } finally {
      setDeletingIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Saved Products</h1>
            <p className="mt-2 text-muted-foreground">View and manage your saved tax information for products</p>
          </div>
          <Link href="/">
            <Button variant="outline">Back to Search</Button>
          </Link>
        </div>

        {products.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground mb-2">No saved products yet</p>
              <p className="text-sm text-muted-foreground mb-4">
                Start searching for products and save them for quick reference
              </p>
              <Link href="/">
                <Button>Start Searching</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Card key={product.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Package className="h-5 w-5 text-primary" />
                        <CardTitle className="text-lg">{product.product_name}</CardTitle>
                      </div>
                      <CardDescription className="flex items-center gap-1">
                        <Badge variant="secondary">{product.category}</Badge>
                      </CardDescription>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(product.id)}
                      disabled={deletingIds.has(product.id)}
                    >
                      {deletingIds.has(product.id) ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-destructive" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">{product.description}</p>

                    <div className="rounded-lg border border-border bg-muted/50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">Tax Rate</span>
                        <span className="text-lg font-semibold text-primary">{product.tax_rate}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>
                        {product.city}, {product.state}
                      </span>
                    </div>

                    <div className="text-xs text-muted-foreground">
                      Saved {new Date(product.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
