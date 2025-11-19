'use client';

/**
 * Variable Input Component
 * 
 * Allows users to define variables (e.g., {location}, {product}) and
 * provide values for expansion
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Plus, Upload, Trash2 } from 'lucide-react';
import { useToast } from '@/lib/hooks/use-toast';

export interface VariableDefinition {
  name: string;
  values: string[];
}

interface VariableInputProps {
  variables: Record<string, string[]>;
  onVariablesChange: (variables: Record<string, string[]>) => void;
}

export function VariableInput({ variables, onVariablesChange }: VariableInputProps) {
  const [newVariableName, setNewVariableName] = useState('');
  const { toast } = useToast();

  const handleAddVariable = () => {
    if (!newVariableName.trim()) return;

    const varName = newVariableName.trim().replace(/[{}]/g, '');
    if (variables[varName]) {
      toast({
        title: 'Variable exists',
        description: `Variable "${varName}" already exists`,
        variant: 'destructive',
      });
      return;
    }

    onVariablesChange({
      ...variables,
      [varName]: [],
    });
    setNewVariableName('');
  };

  const handleRemoveVariable = (varName: string) => {
    const newVars = { ...variables };
    delete newVars[varName];
    onVariablesChange(newVars);
  };

  const handleUpdateValues = (varName: string, values: string[]) => {
    onVariablesChange({
      ...variables,
      [varName]: values,
    });
  };

  const handleFileUpload = (varName: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const values = text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      handleUpdateValues(varName, values);
      toast({
        title: 'Success',
        description: `Imported ${values.length} values for ${varName}`,
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Variable name (e.g., location, product)"
          value={newVariableName}
          onChange={(e) => setNewVariableName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddVariable();
            }
          }}
          className="flex-1"
        />
        <Button onClick={handleAddVariable} size="sm">
          <Plus className="h-4 w-4 mr-1" />
          Add Variable
        </Button>
      </div>

      <div className="space-y-4">
        {Object.entries(variables).map(([varName, values]) => (
          <VariableEditor
            key={varName}
            varName={varName}
            values={values}
            onValuesChange={(newValues) => handleUpdateValues(varName, newValues)}
            onFileUpload={(file) => handleFileUpload(varName, file)}
            onRemove={() => handleRemoveVariable(varName)}
          />
        ))}
      </div>

      {Object.keys(variables).length === 0 && (
        <div className="text-center py-8 border rounded-lg text-muted-foreground">
          <p>No variables defined. Add variables to expand queries.</p>
          <p className="text-sm mt-2">
            Example: Add "location" variable with values ["Chicago", "Detroit"] to generate
            location-specific queries
          </p>
        </div>
      )}
    </div>
  );
}

function VariableEditor({
  varName,
  values,
  onValuesChange,
  onFileUpload,
  onRemove,
}: {
  varName: string;
  values: string[];
  onValuesChange: (values: string[]) => void;
  onFileUpload: (file: File) => void;
  onRemove: () => void;
}) {
  const [valueInput, setValueInput] = useState('');

  const handleAddValue = () => {
    if (!valueInput.trim()) return;
    onValuesChange([...values, valueInput.trim()]);
    setValueInput('');
  };

  const handleRemoveValue = (index: number) => {
    onValuesChange(values.filter((_, i) => i !== index));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">
              <Badge variant="outline">{`{${varName}}`}</Badge>
            </CardTitle>
            <CardDescription>
              {values.length} {values.length === 1 ? 'value' : 'values'} defined
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input
            placeholder="Enter value..."
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddValue();
              }
            }}
          />
          <Button onClick={handleAddValue} size="sm">
            <Plus className="h-4 w-4" />
          </Button>
          <label>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button type="button" variant="outline" size="sm" asChild>
              <span>
                <Upload className="h-4 w-4 mr-1" />
                CSV
              </span>
            </Button>
          </label>
        </div>

        {values.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {values.map((value, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                {value}
                <button
                  onClick={() => handleRemoveValue(index)}
                  className="ml-1 hover:bg-destructive/20 rounded"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

