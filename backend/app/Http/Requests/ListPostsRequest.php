<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ListPostsRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            // 上限は、極端に大きな値で OFFSET が桁あふれするのを防ぐため
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000'],
        ];
    }
}
