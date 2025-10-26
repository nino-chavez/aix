# Content Strategy & Microcopy Guide

**Version:** 1.0.0  
**Date:** 2025-10-25  
**Enforcement:** MANDATORY for all user-facing text  
**Applies to:** All UI copy, labels, messages, documentation

## Purpose

Consistent, clear microcopy reduces cognitive load and builds user confidence. This guide defines voice, tone, and content patterns for AIQ.

---

## Voice & Tone

### Voice (Consistent Always)

AIQ's voice is:
- **Professional** - Enterprise B2B, consultant-grade
- **Confident** - Expert guidance, not tentative
- **Clear** - Direct language, no jargon
- **Helpful** - Solutions-oriented, supportive

**NOT:**
- Casual/playful (not a consumer app)
- Overly technical (avoid acronyms without explanation)
- Passive/uncertain ("maybe try...", "it might...")

---

### Tone (Adapts to Context)

| Context | Tone | Example |
|---------|------|---------|
| **Success** | Congratulatory | "Assessment complete! Score: 68/100" |
| **Error** | Apologetic, helpful | "We couldn't run the assessment. Check your API key in Settings." |
| **Warning** | Cautious, informative | "Deleting this client removes all assessments. This can't be undone." |
| **Empty state** | Encouraging, instructive | "Ready to run your first assessment? It takes about 2 minutes." |
| **Help text** | Explanatory, concise | "Your Anthropic API key (starts with 'sk-ant-')" |

---

## Content Patterns

### Button Labels

**Action-Oriented (Verb + Object):**

```tsx
// ✅ GOOD: Clear, specific actions
<Button>Run Assessment</Button>
<Button>Generate Report</Button>
<Button>Delete Client</Button>
<Button>Save Changes</Button>

// ❌ BAD: Vague, generic
<Button>Submit</Button>  // Submit what?
<Button>OK</Button>      // OK to what?
<Button>Click Here</Button>  // Where is "here"?
```

**Primary vs. Secondary:**

```tsx
// ✅ Primary action: Specific
<DialogFooter>
  <Button variant="outline">Cancel</Button>
  <Button>Delete Permanently</Button>  {/* Specific consequence */}
</DialogFooter>

// ❌ Generic
<DialogFooter>
  <Button variant="outline">No</Button>
  <Button>Yes</Button>  {/* Yes to what? */}
</DialogFooter>
```

---

### Form Labels

**Clear, Concise (1-3 words):**

```tsx
// ✅ GOOD
<FormLabel>Client Domain</FormLabel>
<FormLabel>API Key</FormLabel>
<FormLabel>Assessment Name</FormLabel>

// ❌ BAD: Too wordy
<FormLabel>Please Enter the Client's Primary Website Domain</FormLabel>
```

**Add Help Text for Clarity:**

```tsx
<FormField>
  <FormLabel>Competitors</FormLabel>
  <FormControl>
    <Textarea placeholder="competitor1.com, competitor2.com" />
  </FormControl>
  <FormDescription>
    Comma-separated list (optional). We'll compare your client against these domains.
  </FormDescription>
</FormField>
```

---

### Error Messages

**Formula: Problem + Solution**

```tsx
// ✅ GOOD: Explains problem + suggests fix
<Alert variant="destructive">
  <AlertTitle>Couldn't run assessment</AlertTitle>
  <AlertDescription>
    Invalid API key. Go to Settings → API Keys and enter a valid Anthropic key (starts with "sk-ant-").
  </AlertDescription>
</Alert>

// ❌ BAD: No context or solution
<Alert variant="destructive">Error 401</Alert>
```

---

### Success Messages

**Confirm Action + Next Step (Optional):**

```tsx
// ✅ GOOD: Confirmation + action
toast.success('Assessment completed!', {
  description: 'Score: 68/100 (Good standing)',
  action: {
    label: 'View Results',
    onClick: () => router.push(`/assessments/${id}`)
  }
})

// ✅ GOOD: Simple confirmation
toast.success('Settings saved')

// ❌ BAD: Overly verbose
toast.success('Success! Your settings have been successfully saved to the database and are now active across your entire organization.')
```

---

### Empty States

**Explain + Encourage Action:**

```tsx
// ✅ GOOD: Context + CTA
<EmptyState
  icon={<Sparkles />}
  title="No assessments yet"
  description="Run your first AEO assessment to see citation analytics and competitive benchmarks."
  primaryAction={{
    label: "Run First Assessment",
    href: "/assessments/new"
  }}
  secondaryAction={{
    label: "View Documentation",
    href: "/docs"
  }}
/>

// ❌ BAD: No guidance
<EmptyState title="No data" />
```

---

### Loading States

**Show Progress, Set Expectations:**

```tsx
// ✅ GOOD: Informative
<div>
  <Loader2 className="animate-spin" />
  <p>Running assessment...</p>
  <p className="text-body-sm text-muted-foreground">
    Executing 24 queries across 4 providers (about 2 minutes)
  </p>
</div>

// ❌ BAD: No context
<Loader2 className="animate-spin" />
```

---

### Confirmation Dialogs

**Clear Consequences:**

```tsx
// ✅ GOOD: Specific, clear consequence
<AlertDialog>
  <AlertDialogTitle>Delete Acme Corp?</AlertDialogTitle>
  <AlertDialogDescription>
    This will permanently delete <strong>Acme Corp</strong> and all 12 associated assessments. This action cannot be undone.
  </AlertDialogDescription>
  <AlertDialogFooter>
    <AlertDialogCancel>Cancel</AlertDialogCancel>
    <AlertDialogAction variant="destructive">
      Delete Permanently
    </AlertDialogAction>
  </AlertDialogFooter>
</AlertDialog>

// ❌ BAD: Vague
<AlertDialog>
  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
  <AlertDialogDescription>
    You can't undo this.
  </AlertDialogDescription>
</AlertDialog>
```

---

## Terminology Standards

### Consistent Terms (Use Everywhere)

| Concept | Term | NOT |
|---------|------|-----|
| AEO analysis | Assessment | Evaluation, Report, Scan |
| Company being assessed | Client | Customer, Account |
| Competing companies | Competitors | Rivals |
| AI search engines | Providers (LLMs) | Models, APIs |
| 0-100 metric | Score | Rating, Grade |
| Four categories | Dimensions | Categories, Pillars |
| Generated PDF | Report | Document, Export |

---

## Writing Guidelines

### 1. Active Voice (Preferred)
```
✅ "Run assessment"
❌ "Assessment can be run"
```

### 2. Present Tense
```
✅ "Delete this client"
❌ "This client will be deleted"
```

### 3. Second Person ("You")
```
✅ "Your API key is invalid"
❌ "The API key is invalid"
```

### 4. Avoid Jargon
```
✅ "AI search engine visibility"
❌ "AEO/GEO LLM SERP optimization"
```

### 5. Use Numbers (Not Words)
```
✅ "12 assessments"
❌ "Twelve assessments"
```

### 6. Keep It Short
```
✅ "Saved"
❌ "Your changes have been successfully saved"
```

---

## Content Checklist

### Pre-Implementation:
- [ ] Voice matches AIQ brand (professional, confident, clear)
- [ ] Tone appropriate for context (success, error, help)
- [ ] Terminology consistent with standards
- [ ] Action labels specific (not generic "Submit")
- [ ] Error messages explain problem + solution
- [ ] Empty states encourage action

### Post-Implementation:
- [ ] All text reviewed for typos
- [ ] All labels grammatically correct
- [ ] All error messages tested and actionable
- [ ] All success messages brief and encouraging
- [ ] All help text concise and helpful

---

## Related Documentation

- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`
- **Information Architecture:** `.agent-os/instructions/design/information-architecture.md`

---

**Version:** 1.0.0  
**Last Updated:** 2025-10-25  
**Status:** Active Enforcement Document
