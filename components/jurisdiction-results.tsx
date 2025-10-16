"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Building2, Percent, Loader2, CheckCircle2, AlertCircle } from "lucide-react"

interface JurisdictionResultsProps {
  searchQuery: string
  onSelect: (jurisdiction: { name: string; state: string; county?: string; taxRate: number }) => void
}

interface Jurisdiction {
  id: number
  name: string
  state: string
  county: string
  zipCode: string
  stateTaxRate: number
  countyTaxRate: number
  cityTaxRate: number
  totalTaxRate: number
  specialDistricts: string[]
  effectiveDate: string
  displayName?: string
  dataSource?: string
}

export function JurisdictionResults({ searchQuery, onSelect }: JurisdictionResultsProps) {
  const [jurisdictions, setJurisdictions] = useState<Jurisdiction[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchJurisdictions = async () => {
      if (!searchQuery.trim()) return

      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/search-jurisdiction?q=${encodeURIComponent(searchQuery)}`)

        if (!response.ok) {
          throw new Error("Failed to fetch jurisdictions")
        }

        const data = await response.json()
        setJurisdictions(data.jurisdictions || [])
      } catch (err) {
        console.error("[v0] Error fetching jurisdictions:", err)
        setError("Unable to fetch jurisdiction data. Please try again.")
      } finally {
        setLoading(false)
      }
    }

    fetchJurisdictions()
  }, [searchQuery])

  const handleSelect = (jurisdiction: Jurisdiction) => {
    onSelect({
      name: jurisdiction.name,
      state: jurisdiction.state,
      county: jurisdiction.county,
      taxRate: jurisdiction.totalTaxRate,
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-lg text-muted-foreground">Searching jurisdictions...</span>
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

  if (jurisdictions.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No jurisdictions found for "{searchQuery}". Try searching for a city, state, or ZIP code.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-bold text-foreground">
          Jurisdiction Results
          <span className="ml-3 text-base font-normal text-muted-foreground">
            ({jurisdictions.length} {jurisdictions.length === 1 ? "result" : "results"})
          </span>
        </h3>
      </div>

      <div className="grid gap-6">
        {jurisdictions.map((jurisdiction) => (
          <Card key={jurisdiction.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    <CardTitle className="text-xl">{jurisdiction.name}</CardTitle>
                    {jurisdiction.dataSource && jurisdiction.dataSource !== "estimated" ? (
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
                    <Building2 className="h-4 w-4" />
                    {jurisdiction.county} • ZIP: {jurisdiction.zipCode}
                  </CardDescription>
                  {jurisdiction.displayName && (
                    <p className="mt-1 text-xs text-muted-foreground">{jurisdiction.displayName}</p>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-primary">{jurisdiction.totalTaxRate}%</div>
                  <p className="text-sm text-muted-foreground">Total Tax Rate</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Tax Breakdown */}
                <div>
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Percent className="h-4 w-4" />
                    Tax Rate Breakdown
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg border border-border bg-muted/50 p-3">
                      <p className="text-xs text-muted-foreground">State Tax</p>
                      <p className="text-lg font-semibold text-foreground">{jurisdiction.stateTaxRate}%</p>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/50 p-3">
                      <p className="text-xs text-muted-foreground">County Tax</p>
                      <p className="text-lg font-semibold text-foreground">{jurisdiction.countyTaxRate}%</p>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/50 p-3">
                      <p className="text-xs text-muted-foreground">City Tax</p>
                      <p className="text-lg font-semibold text-foreground">{jurisdiction.cityTaxRate}%</p>
                    </div>
                    <div className="rounded-lg border border-border bg-primary/10 p-3">
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-lg font-semibold text-primary">{jurisdiction.totalTaxRate}%</p>
                    </div>
                  </div>
                </div>

                {/* Special Districts */}
                {jurisdiction.specialDistricts.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-foreground">Special Tax Districts</h4>
                    <div className="flex flex-wrap gap-2">
                      {jurisdiction.specialDistricts.map((district, index) => (
                        <Badge key={index} variant="secondary">
                          {district}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Effective Date</span>
                      <span className="font-medium text-foreground">{jurisdiction.effectiveDate}</span>
                    </div>
                    {jurisdiction.dataSource && jurisdiction.dataSource !== "estimated" && (
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Source</span>
                        <a
                          href={jurisdiction.dataSource}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          View Source
                        </a>
                      </div>
                    )}
                  </div>
                  <Button onClick={() => handleSelect(jurisdiction)} size="lg">
                    Select & Search Products
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
