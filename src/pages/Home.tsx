import { useState } from 'react'
import { callAIAgent } from '@/utils/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import {
  FileText,
  Upload,
  Settings,
  BarChart,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Copy,
  Download,
  Loader2,
  Home as HomeIcon,
  Clock,
  ChevronRight
} from 'lucide-react'

// Agent IDs from workflow
const ORCHESTRATOR_AGENT_ID = "697fd543066158e77fde8831"
const RAG_ID = "697fd46f47177de38546dd6e"

// TypeScript interfaces based on ACTUAL test response schemas
interface Violation {
  violation_id: string
  severity: string
  category: string
  issue: string
  flagged_text: string
  suggested_fix?: string
  location: string
  rule_violated?: string
  issue_description?: string
}

interface ExecutiveSummary {
  compliance_score: number
  overall_status: string
  content_type: string
  key_findings: string[]
  critical_issues_count: number
  recommended_action: string
}

interface DetailedFindings {
  violations: Violation[]
  positive_aspects: string[]
  risk_assessment: string
}

interface Recommendations {
  immediate_actions: string[]
  suggested_improvements: string[]
  best_practices: string[]
}

interface NextSteps {
  for_marketing_team: string[]
  for_legal_review: string[]
  timeline_recommendation: string
}

interface Appendix {
  rules_applied: number
  documents_referenced: string[]
  analysis_metadata: {
    content_length: string
    channel: string
    strictness_level: string
  }
}

interface ComplianceReport {
  executive_summary: ExecutiveSummary
  detailed_findings: DetailedFindings
  recommendations: Recommendations
  next_steps: NextSteps
  appendix: Appendix
}

// Navigation component
function Sidebar() {
  return (
    <div className="w-64 bg-[#1a365d] text-white min-h-screen p-6 flex flex-col">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">BrandGuard</h1>
            <p className="text-xs text-white/60">Compliance AI</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-2">
        <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/10 text-white font-medium">
          <HomeIcon className="w-5 h-5" />
          Dashboard
        </button>
        <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white/70 hover:bg-white/5 hover:text-white transition-colors">
          <FileText className="w-5 h-5" />
          Brand Assets
        </button>
        <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white/70 hover:bg-white/5 hover:text-white transition-colors">
          <Clock className="w-5 h-5" />
          History
        </button>
      </nav>

      <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white/70 hover:bg-white/5 hover:text-white transition-colors mt-auto">
        <Settings className="w-5 h-5" />
        Settings
      </button>
    </div>
  )
}

// Score Gauge Component
function ComplianceScoreGauge({ score }: { score: number }) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return { bg: 'bg-[#38a169]', text: 'text-[#38a169]', border: 'border-[#38a169]' }
    if (score >= 50) return { bg: 'bg-[#d69e2e]', text: 'text-[#d69e2e]', border: 'border-[#d69e2e]' }
    return { bg: 'bg-[#e53e3e]', text: 'text-[#e53e3e]', border: 'border-[#e53e3e]' }
  }

  const colors = getScoreColor(score)
  const circumference = 2 * Math.PI * 80
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center justify-center p-6">
      <div className="relative w-48 h-48">
        <svg className="transform -rotate-90 w-48 h-48">
          <circle
            cx="96"
            cy="96"
            r="80"
            stroke="#e5e7eb"
            strokeWidth="12"
            fill="none"
          />
          <circle
            cx="96"
            cy="96"
            r="80"
            stroke="currentColor"
            strokeWidth="12"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={colors.text}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className={cn("text-5xl font-bold", colors.text)}>{score}</div>
          <div className="text-sm text-gray-500 mt-1">Compliance Score</div>
        </div>
      </div>
    </div>
  )
}

// Severity Badge
function SeverityBadge({ severity }: { severity: string }) {
  const lowerSeverity = severity.toLowerCase()

  if (lowerSeverity === 'critical') {
    return <Badge className="bg-[#e53e3e] hover:bg-[#e53e3e]/90 text-white">Critical</Badge>
  }
  if (lowerSeverity === 'recommended') {
    return <Badge className="bg-[#d69e2e] hover:bg-[#d69e2e]/90 text-white">Recommended</Badge>
  }
  return <Badge variant="outline" className="border-gray-300 text-gray-600">Optional</Badge>
}

// Loading Progress Component
function LoadingProgress({ step }: { step: number }) {
  const steps = [
    'Extracting brand rules...',
    'Analyzing content context...',
    'Evaluating compliance...',
    'Generating recommendations...'
  ]

  return (
    <div className="space-y-4 p-8">
      <div className="flex items-center justify-center mb-6">
        <Loader2 className="w-8 h-8 animate-spin text-[#1a365d]" />
      </div>
      {steps.map((text, idx) => (
        <div key={idx} className="flex items-center gap-3">
          {idx < step ? (
            <CheckCircle className="w-5 h-5 text-[#38a169] flex-shrink-0" />
          ) : idx === step ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#1a365d] flex-shrink-0" />
          ) : (
            <div className="w-5 h-5 border-2 border-gray-300 rounded-full flex-shrink-0" />
          )}
          <span className={cn(
            "text-sm",
            idx < step ? "text-gray-900 font-medium" : idx === step ? "text-[#1a365d] font-medium" : "text-gray-400"
          )}>
            {text}
          </span>
        </div>
      ))}
    </div>
  )
}

// Main Home Component
export default function Home() {
  const [content, setContent] = useState('')
  const [channel, setChannel] = useState('Website')
  const [region, setRegion] = useState('North America')
  const [strictness, setStrictness] = useState('Balanced')
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [report, setReport] = useState<ComplianceReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async () => {
    if (!content.trim()) {
      setError('Please enter content to analyze')
      return
    }

    if (content.length < 100) {
      setError('Content must be at least 100 characters')
      return
    }

    if (content.length > 10000) {
      setError('Content must be less than 10,000 characters')
      return
    }

    setLoading(true)
    setError(null)
    setReport(null)
    setLoadingStep(0)

    // Simulate progress steps
    const stepInterval = setInterval(() => {
      setLoadingStep(prev => Math.min(prev + 1, 3))
    }, 2000)

    try {
      const message = `Analyze this content for brand compliance:

Content: ${content}

Channel: ${channel}
Region: ${region}
Strictness Level: ${strictness}

Please provide a comprehensive compliance report.`

      const result = await callAIAgent(message, ORCHESTRATOR_AGENT_ID)

      clearInterval(stepInterval)

      if (result.success && result.response.status === 'success') {
        // Extract the final report from the response
        // The orchestrator returns final_output containing the assembled report
        const finalOutput = result.response.result?.final_output || result.response.result

        // If final_output exists and has the report structure, use it
        if (finalOutput.executive_summary) {
          setReport(finalOutput as ComplianceReport)
        } else {
          // Fallback to using the result directly
          setReport(result.response.result as ComplianceReport)
        }
      } else {
        setError(result.response.message || result.error || 'Analysis failed')
      }
    } catch (err) {
      clearInterval(stepInterval)
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setLoading(false)
      setLoadingStep(0)
    }
  }

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const handleDownloadReport = () => {
    if (!report) return

    const reportText = `
BRAND COMPLIANCE REPORT
Generated: ${new Date().toLocaleString()}

COMPLIANCE SCORE: ${report.executive_summary.compliance_score}/100
Status: ${report.executive_summary.overall_status}

KEY FINDINGS:
${report.executive_summary.key_findings.map(f => `- ${f}`).join('\n')}

VIOLATIONS:
${report.detailed_findings.violations.map((v, i) => `
${i + 1}. ${v.category} (${v.severity})
   Issue: ${v.issue}
   Flagged Text: "${v.flagged_text}"
   Suggested Fix: ${v.suggested_fix || 'N/A'}
   Location: ${v.location}
`).join('\n')}

POSITIVE ASPECTS:
${report.detailed_findings.positive_aspects.map(p => `- ${p}`).join('\n')}

RECOMMENDATIONS:
Immediate Actions:
${report.recommendations.immediate_actions.map(a => `- ${a}`).join('\n')}

Suggested Improvements:
${report.recommendations.suggested_improvements.map(i => `- ${i}`).join('\n')}

NEXT STEPS:
Marketing Team:
${report.next_steps.for_marketing_team.map(s => `- ${s}`).join('\n')}

Legal Review:
${report.next_steps.for_legal_review.map(s => `- ${s}`).join('\n')}

Timeline: ${report.next_steps.timeline_recommendation}
`.trim()

    const blob = new Blob([reportText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `compliance-report-${Date.now()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const charCount = content.length
  const charColor = charCount < 100 ? 'text-red-500' : charCount > 10000 ? 'text-red-500' : 'text-gray-500'

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <div className="flex-1 flex">
        {/* Input Panel */}
        <div className="w-1/2 border-r border-gray-200 bg-white">
          <ScrollArea className="h-screen">
            <div className="p-8 space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Brand Compliance Analysis</h2>
                <p className="text-gray-600">Upload brand assets and submit content for compliance review</p>
              </div>

              {/* Brand Assets Upload */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Brand Assets Library
                  </CardTitle>
                  <CardDescription>
                    Upload brand guidelines, style guides, and compliance documents (PDF, DOCX, TXT, max 25MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <KnowledgeBaseUpload ragId={RAG_ID} />
                </CardContent>
              </Card>

              {/* Content Input */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Content to Review
                  </CardTitle>
                  <CardDescription>
                    Paste the marketing content you want to analyze (100-10,000 characters)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Enter your marketing content here..."
                      className="min-h-[200px] font-mono text-sm"
                    />
                    <div className="flex justify-between items-center text-xs">
                      <span className={charColor}>
                        {charCount.toLocaleString()} / 10,000 characters
                      </span>
                      {charCount < 100 && (
                        <span className="text-red-500">Minimum 100 characters required</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Configuration */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Analysis Configuration
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Channel Type</Label>
                    <Select value={channel} onValueChange={setChannel}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Website">Website</SelectItem>
                        <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                        <SelectItem value="Event">Event Materials</SelectItem>
                        <SelectItem value="Sales Deck">Sales Deck</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Region / Market</Label>
                    <Select value={region} onValueChange={setRegion}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="North America">North America</SelectItem>
                        <SelectItem value="Europe">Europe</SelectItem>
                        <SelectItem value="Asia Pacific">Asia Pacific</SelectItem>
                        <SelectItem value="Latin America">Latin America</SelectItem>
                        <SelectItem value="Global">Global</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Strictness Level</Label>
                    <Select value={strictness} onValueChange={setStrictness}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Strict">Strict - Flag all potential issues</SelectItem>
                        <SelectItem value="Balanced">Balanced - Standard compliance</SelectItem>
                        <SelectItem value="Flexible">Flexible - Critical issues only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Analyze Button */}
              <Button
                onClick={handleAnalyze}
                disabled={loading || charCount < 100 || charCount > 10000}
                className="w-full bg-[#1a365d] hover:bg-[#1a365d]/90 text-white py-6 text-lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing Content...
                  </>
                ) : (
                  <>
                    <BarChart className="w-5 h-5 mr-2" />
                    Analyze Content
                  </>
                )}
              </Button>

              {error && (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="p-4 flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-red-900">Error</p>
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Report Panel */}
        <div className="w-1/2 bg-gray-50">
          <ScrollArea className="h-screen">
            <div className="p-8">
              {loading ? (
                <Card>
                  <CardContent className="p-0">
                    <LoadingProgress step={loadingStep} />
                  </CardContent>
                </Card>
              ) : report ? (
                <div className="space-y-6">
                  {/* Score Gauge */}
                  <Card>
                    <CardContent className="p-0">
                      <ComplianceScoreGauge score={report.executive_summary.compliance_score} />
                      <div className="px-6 pb-6 text-center">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100">
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            report.executive_summary.compliance_score >= 80 ? "bg-[#38a169]" :
                            report.executive_summary.compliance_score >= 50 ? "bg-[#d69e2e]" : "bg-[#e53e3e]"
                          )} />
                          <span className="text-sm font-medium text-gray-700">
                            {report.executive_summary.overall_status.replace(/_/g, ' ').toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Executive Summary */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Executive Summary</CardTitle>
                      <CardDescription>{report.executive_summary.content_type}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <div className="text-sm text-gray-600 mb-1">Critical Issues</div>
                          <div className="text-2xl font-bold text-gray-900">
                            {report.executive_summary.critical_issues_count}
                          </div>
                        </div>
                        <Separator orientation="vertical" className="h-12" />
                        <div className="flex-1">
                          <div className="text-sm text-gray-600 mb-1">Action Required</div>
                          <div className="text-sm font-medium text-gray-900">
                            {report.executive_summary.recommended_action.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-gray-700">Key Findings</h4>
                        <ul className="space-y-2">
                          {report.executive_summary.key_findings.map((finding, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                              <ChevronRight className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
                              <span>{finding}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Violations */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Compliance Findings</CardTitle>
                      <CardDescription>
                        {report.detailed_findings.violations.length} issue{report.detailed_findings.violations.length !== 1 ? 's' : ''} identified
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="multiple" className="w-full">
                        {report.detailed_findings.violations.map((violation, idx) => (
                          <AccordionItem key={violation.violation_id || idx} value={`item-${idx}`}>
                            <AccordionTrigger className="hover:no-underline">
                              <div className="flex items-center gap-3 text-left">
                                <SeverityBadge severity={violation.severity} />
                                <div className="flex-1">
                                  <div className="font-medium text-gray-900">{violation.category}</div>
                                  <div className="text-sm text-gray-500 mt-1">{violation.location}</div>
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent>
                              <div className="space-y-4 pt-2">
                                <div>
                                  <div className="text-xs font-medium text-gray-500 uppercase mb-1">Issue</div>
                                  <div className="text-sm text-gray-700">{violation.issue}</div>
                                </div>

                                {violation.flagged_text && (
                                  <div>
                                    <div className="text-xs font-medium text-gray-500 uppercase mb-1">Flagged Text</div>
                                    <div className="text-sm bg-red-50 border border-red-200 rounded p-3 font-mono">
                                      {violation.flagged_text}
                                    </div>
                                  </div>
                                )}

                                {violation.suggested_fix && (
                                  <div>
                                    <div className="text-xs font-medium text-gray-500 uppercase mb-2 flex items-center justify-between">
                                      <span>Suggested Fix</span>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleCopyText(violation.suggested_fix!)}
                                        className="h-6 text-xs"
                                      >
                                        <Copy className="w-3 h-3 mr-1" />
                                        Copy
                                      </Button>
                                    </div>
                                    <div className="text-sm bg-green-50 border border-green-200 rounded p-3 font-mono">
                                      {violation.suggested_fix}
                                    </div>
                                  </div>
                                )}

                                {violation.rule_violated && (
                                  <div>
                                    <div className="text-xs font-medium text-gray-500 uppercase mb-1">Brand Rule</div>
                                    <div className="text-sm text-gray-600 italic">{violation.rule_violated}</div>
                                  </div>
                                )}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>

                  {/* Positive Aspects */}
                  {report.detailed_findings.positive_aspects.length > 0 && (
                    <Card className="border-green-200 bg-green-50/50">
                      <CardHeader>
                        <CardTitle className="text-green-900 flex items-center gap-2">
                          <CheckCircle className="w-5 h-5" />
                          What's Working Well
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {report.detailed_findings.positive_aspects.map((aspect, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-green-800">
                              <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <span>{aspect}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {/* Risk Assessment */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Risk Assessment
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-700">{report.detailed_findings.risk_assessment}</p>
                    </CardContent>
                  </Card>

                  {/* Recommendations */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Recommendations</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium text-sm text-red-900 mb-2 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" />
                          Immediate Actions
                        </h4>
                        <ul className="space-y-1.5 ml-6">
                          {report.recommendations.immediate_actions.map((action, idx) => (
                            <li key={idx} className="text-sm text-gray-700 list-disc">{action}</li>
                          ))}
                        </ul>
                      </div>

                      <Separator />

                      <div>
                        <h4 className="font-medium text-sm text-amber-900 mb-2 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" />
                          Suggested Improvements
                        </h4>
                        <ul className="space-y-1.5 ml-6">
                          {report.recommendations.suggested_improvements.map((improvement, idx) => (
                            <li key={idx} className="text-sm text-gray-700 list-disc">{improvement}</li>
                          ))}
                        </ul>
                      </div>

                      <Separator />

                      <div>
                        <h4 className="font-medium text-sm text-blue-900 mb-2 flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Best Practices
                        </h4>
                        <ul className="space-y-1.5 ml-6">
                          {report.recommendations.best_practices.map((practice, idx) => (
                            <li key={idx} className="text-sm text-gray-700 list-disc">{practice}</li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Next Steps */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Next Steps</CardTitle>
                      <CardDescription>
                        Timeline: <span className="font-medium text-gray-900">{report.next_steps.timeline_recommendation}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium text-sm text-gray-700 mb-2">For Marketing Team</h4>
                        <ul className="space-y-1.5 ml-6">
                          {report.next_steps.for_marketing_team.map((step, idx) => (
                            <li key={idx} className="text-sm text-gray-600 list-disc">{step}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-medium text-sm text-gray-700 mb-2">For Legal Review</h4>
                        <ul className="space-y-1.5 ml-6">
                          {report.next_steps.for_legal_review.map((step, idx) => (
                            <li key={idx} className="text-sm text-gray-600 list-disc">{step}</li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Appendix */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Analysis Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Rules Applied</div>
                          <div className="text-sm font-medium text-gray-900">{report.appendix.rules_applied}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Content Length</div>
                          <div className="text-sm font-medium text-gray-900">{report.appendix.analysis_metadata.content_length}</div>
                        </div>
                      </div>

                      {report.appendix.documents_referenced.length > 0 && (
                        <div>
                          <div className="text-xs text-gray-500 mb-2">Documents Referenced</div>
                          <div className="flex flex-wrap gap-2">
                            {report.appendix.documents_referenced.map((doc, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {doc}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <Button onClick={handleDownloadReport} className="flex-1 bg-[#1a365d] hover:bg-[#1a365d]/90">
                      <Download className="w-4 h-4 mr-2" />
                      Download Report
                    </Button>
                    <Button
                      onClick={() => handleCopyText(JSON.stringify(report, null, 2))}
                      variant="outline"
                      className="flex-1"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Full Report
                    </Button>
                  </div>
                </div>
              ) : (
                <Card className="border-dashed border-2">
                  <CardContent className="p-12 text-center">
                    <BarChart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Analysis Yet</h3>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto">
                      Upload your brand assets, enter content, and click "Analyze Content" to generate a comprehensive compliance report.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
