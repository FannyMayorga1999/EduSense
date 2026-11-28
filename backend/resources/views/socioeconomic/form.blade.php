<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>Ficha socioeconómica — {{ $student->full_name }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 12px; color: #292524; margin: 0; padding: 24px; }
        h1 { font-size: 18px; color: #0F9D8A; margin: 0 0 4px; }
        .subtitle { font-size: 11px; color: #57534E; margin: 0 0 6px; }
        .identity { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        .identity td { padding: 4px 8px; border-bottom: 1px solid #E7E5E4; }
        .identity td.label { font-weight: bold; width: 30%; }
        h2 { font-size: 13px; background: #F0FDFA; color: #0F766E; padding: 6px 8px; margin: 16px 0 6px; }
        .group-title { font-size: 12px; font-weight: bold; color: #0F766E; margin: 8px 0 2px; }
        table.data { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
        table.data td { padding: 4px 8px; border-bottom: 1px solid #F5F5F4; vertical-align: top; }
        table.data td.label { font-weight: bold; width: 45%; color: #44403C; }
        .footer { margin-top: 24px; font-size: 10px; color: #A8A29E; border-top: 1px solid #E7E5E4; padding-top: 6px; }
    </style>
</head>
<body>
<h1>Ficha socioeconómica estudiantil</h1>
<p class="subtitle">Documento generado por EduSense</p>

<table class="identity">
    <tr>
        <td class="label">Estudiante</td>
        <td>{{ $student->full_name }}</td>
    </tr>
    <tr>
        <td class="label">Documento</td>
        <td>{{ $student->document_type }} {{ $student->document_number }}</td>
    </tr>
    <tr>
        <td class="label">Fecha de nacimiento</td>
        <td>{{ $student->birth_date?->format('d/m/Y') ?? '—' }}</td>
    </tr>
    <tr>
        <td class="label">Estado de la ficha</td>
        <td>{{ $status }}</td>
    </tr>
    <tr>
        <td class="label">Última actualización</td>
        <td>{{ $form->updated_at->format('d/m/Y H:i') }}</td>
    </tr>
</table>

@foreach ($sections as $section)
    <h2>{{ $section['label'] }}</h2>

    @if ($section['is_repeatable'])
        @if (empty($section['groups']))
            <p class="subtitle">Sin registros.</p>
        @endif

        @foreach ($section['groups'] as $index => $group)
            <div class="group-title">Entrada {{ $index + 1 }}</div>
            <table class="data">
                @foreach ($group as $row)
                    <tr>
                        <td class="label">{{ $row['label'] }}</td>
                        <td>{{ $row['value'] }}</td>
                    </tr>
                @endforeach
            </table>
        @endforeach
    @else
        <table class="data">
            @foreach ($section['groups'][0] as $row)
                <tr>
                    <td class="label">{{ $row['label'] }}</td>
                    <td>{{ $row['value'] }}</td>
                </tr>
            @endforeach
        </table>
    @endif
@endforeach

<div class="footer">
    Ficha socioeconómica estudiantil · {{ $form->updated_at->format('d/m/Y H:i') }} · EduSense
</div>
</body>
</html>
