"use client"

import type React from "react"
import Link from "next/link"
import { useState } from "react"
import { Search, MapPin, Package, Building2, TrendingUp, BookmarkCheck, Upload, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { JurisdictionResults } from "@/components/jurisdiction-results"
import { ProductResults } from "@/components/product-results"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"

interface SelectedJurisdiction {
  name: string
  state: string
  county?: string
  taxRate: number
}

export default function TaxLookupPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [submittedQuery, setSubmittedQuery] = useState("")
  const [activeTab, setActiveTab] = useState("jurisdiction")
  const [hasSearched, setHasSearched] = useState(false)
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<SelectedJurisdiction | null>(null)
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setSubmittedQuery(searchQuery)
      setHasSearched(true)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const handleJurisdictionSelect = (jurisdiction: SelectedJurisdiction) => {
    setSelectedJurisdiction(jurisdiction)
    setActiveTab("product")
    setSearchQuery("")
    setSubmittedQuery("")
    setHasSearched(false)
  }

  const handleClearJurisdiction = () => {
    setSelectedJurisdiction(null)
    setActiveTab("jurisdiction")
    setSearchQuery("")
    setSubmittedQuery("")
    setHasSearched(false)
    setUploadedFileName(null)
  }

  const handleCSVUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith(".csv")) {
      toast({
        title: "Invalid file type",
        description: "Please upload a CSV file",
        variant: "destructive",
      })
      return
    }

    try {
      const text = await file.text()
      const lines = text.split("\n").filter((line) => line.trim())

      if (lines.length === 0) {
        toast({
          title: "Empty file",
          description: "The CSV file is empty",
          variant: "destructive",
        })
        return
      }

      // Parse CSV header to find "Product" column
      const header = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))
      const productColumnIndex = header.findIndex(
        (h) => h.toLowerCase() === "product" || h.toLowerCase() === "product name",
      )

      if (productColumnIndex === -1) {
        toast({
          title: "Column not found",
          description: 'CSV must have a "Product" column',
          variant: "destructive",
        })
        return
      }

      // Extract unique product names
      const products = new Set<string>()
      for (let i = 1; i < lines.length; i++) {
        const columns = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""))
        const productName = columns[productColumnIndex]
        if (productName && productName.trim()) {
          products.add(productName.trim())
        }
      }

      if (products.size === 0) {
        toast({
          title: "No products found",
          description: "No product names found in the CSV file",
          variant: "destructive",
        })
        return
      }

      // Set products in textarea (one per line)
      const productList = Array.from(products).join("\n")
      setSearchQuery(productList)
      setUploadedFileName(file.name)

      toast({
        title: "CSV uploaded successfully",
        description: `Found ${products.size} unique products`,
      })
    } catch (error) {
      console.error("[v0] Error parsing CSV:", error)
      toast({
        title: "Error parsing CSV",
        description: "Failed to parse the CSV file. Please check the format.",
        variant: "destructive",
      })
    }

    // Reset file input
    event.target.value = ""
  }

  const handleClearCSV = () => {
    setUploadedFileName(null)
    setSearchQuery("")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <TrendingUp className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Indirect Tax Lookup</h1>
                <p className="text-sm text-muted-foreground">Jurisdiction & Product Tax Intelligence</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/saved">
                <Button variant="outline" className="gap-2 bg-transparent">
                  <BookmarkCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Saved Products</span>
                </Button>
              </Link>
              <Badge variant="secondary" className="hidden md:flex">
                Enterprise Edition
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-4xl font-bold text-foreground text-balance">
            Accurate Tax Rates for Every Jurisdiction
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground text-pretty">
            Search thousands of tax jurisdictions and product categories to ensure compliance and accuracy in your tax
            calculations.
          </p>
        </div>

        {selectedJurisdiction && (
          <Alert className="mb-6">
            <MapPin className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span>
                Selected Jurisdiction: <strong>{selectedJurisdiction.name}</strong> (Tax Rate:{" "}
                {selectedJurisdiction.taxRate}%)
              </span>
              <Button variant="ghost" size="sm" onClick={handleClearJurisdiction}>
                Change
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Search Section */}
        <Card className="mb-8">
          <CardHeader>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
                <TabsTrigger value="jurisdiction" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Jurisdiction
                </TabsTrigger>
                <TabsTrigger value="product" className="flex items-center gap-2" disabled={!selectedJurisdiction}>
                  <Package className="h-4 w-4" />
                  Product
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            {activeTab === "jurisdiction" ? (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search by city, state, or ZIP code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="pl-10 h-12 text-base"
                  />
                </div>
                <Button onClick={handleSearch} size="lg" className="px-8">
                  Search
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label htmlFor="csv-upload" className="cursor-pointer">
                      <div className="flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 hover:bg-accent hover:text-accent-foreground transition-colors">
                        <Upload className="h-4 w-4" />
                        <span className="text-sm font-medium">Upload CSV</span>
                      </div>
                      <input id="csv-upload" type="file" accept=".csv" onChange={handleCSVUpload} className="hidden" />
                    </label>
                  </div>
                  {uploadedFileName && (
                    <div className="flex items-center gap-2 rounded-md border border-input bg-muted px-3 py-2">
                      <span className="text-sm text-muted-foreground">{uploadedFileName}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleClearCSV}
                        className="h-auto p-1 hover:bg-transparent"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <Package className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <textarea
                    placeholder="Enter products (one per line) or upload a CSV file"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[120px] rounded-md border border-input bg-background px-3 py-2 pl-10 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                  />
                </div>
                <Button onClick={handleSearch} size="lg" className="w-full">
                  Search All Products
                </Button>
              </div>
            )}
            <p className="mt-3 text-sm text-muted-foreground">
              {activeTab === "jurisdiction"
                ? 'Example: "New York, NY" or "90210" or "California"'
                : 'Enter products manually (one per line) or upload a CSV file with a "Product" column'}
            </p>
          </CardContent>
        </Card>

        {/* Results Section */}
        {hasSearched && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {activeTab === "jurisdiction" ? (
              <JurisdictionResults searchQuery={submittedQuery} onSelect={handleJurisdictionSelect} />
            ) : (
              <ProductResults searchQuery={submittedQuery} selectedJurisdiction={selectedJurisdiction!} />
            )}
          </div>
        )}

        {/* Features Section */}
        {!hasSearched && (
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Jurisdiction Coverage</CardTitle>
                <CardDescription>
                  Access tax rates for over 15,000 jurisdictions across all 50 states and territories.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Product Categories</CardTitle>
                <CardDescription>
                  Comprehensive product taxability rules for thousands of items and services.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Building2 className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Real-Time Updates</CardTitle>
                <CardDescription>
                  Stay compliant with continuously updated tax rates and regulatory changes.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}
