<?php

namespace App\Http\Controllers\Codebook;

use App\Http\Controllers\Controller;
use App\Http\Requests\Codebook\DocumentTypeRequest;
use App\Models\DocumentType;
use Inertia\Inertia;
use Inertia\Response;

class DocumentTypesController extends Controller
{
    public function index(): Response
    {
        $types = DocumentType::withTrashed()
            ->withCount('documents')
            ->orderBy('name')
            ->get()
            ->map(fn (DocumentType $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'description' => $t->description,
                'is_active' => $t->is_active,
                'deleted_at' => $t->deleted_at,
                'employees_count' => $t->documents_count,
            ]);

        return Inertia::render('Codebook/DocumentTypes/Index', [
            'documentTypes' => $types,
        ]);
    }

    public function store(DocumentTypeRequest $request)
    {
        DocumentType::create($request->validated() + ['is_active' => true]);

        return redirect()->back()->with('success', __('Document type created successfully.'));
    }

    public function update(DocumentTypeRequest $request, DocumentType $documentType)
    {
        $documentType->update($request->validated());

        return redirect()->back()->with('success', __('Document type updated successfully.'));
    }

    public function destroy(DocumentType $documentType)
    {
        $documentType->delete();

        return redirect()->back()->with('success', __('Document type deleted successfully.'));
    }
}
