import { memo, useState } from 'react'
import { FlatList, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { registrarEvento } from '../api/client'
import { colores } from '../theme/colores'
import { estilosInicio } from '../theme/estilosInicio'
import { numeroWhatsApp } from '../utils/configuracion'
import { obtenerPresentacionServicio, opcionesHorarios } from '../utils/servicios'

const formatoFecha = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' })
const formatoHorario = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

const SeccionReservaTurno = memo(function SeccionReservaTurno({ servicios, errorServicios }) {
  const [servicioSeleccionadoId, setServicioSeleccionadoId] = useState(null)
  const [nombre, setNombre] = useState('')
  const [comentario, setComentario] = useState('')
  const [fecha, setFecha] = useState(null)
  const [horario, setHorario] = useState(null)
  const [mensaje, setMensaje] = useState('')
  const [selectorHorarioVisible, setSelectorHorarioVisible] = useState(false)
  const servicioSeleccionado = servicios.find((servicio) => servicio.id === servicioSeleccionadoId)
    || servicios[0]
    || null
  const horarioSeleccionado = horario
    ? `${String(horario.getHours()).padStart(2, '0')}:${String(horario.getMinutes()).padStart(2, '0')}`
    : null

  function elegirFecha() {
    DateTimePickerAndroid.open({
      value: fecha || new Date(),
      mode: 'date',
      minimumDate: new Date(),
      onChange(evento, valor) {
        if (evento.type === 'set' && valor) setFecha(valor)
      },
    })
  }

  function seleccionarHorario(valor) {
    const [horas, minutos] = valor.split(':').map(Number)
    const horarioElegido = new Date(fecha || new Date())
    horarioElegido.setHours(horas, minutos, 0, 0)
    setHorario(horarioElegido)
    setSelectorHorarioVisible(false)
  }

  async function solicitarTurno() {
    if (!servicioSeleccionado || !fecha || !horario) {
      setMensaje('Elegí un servicio, un día y un horario.')
      return
    }

    const lineasMensaje = [
      'Hola Rocío, quisiera consultar por un turno:',
      `• Servicio: ${obtenerPresentacionServicio(servicioSeleccionado).nombre} (${servicioSeleccionado.durationMinutes} min)`,
      servicioSeleccionado.priceArs > 0
        ? `• Precio publicado: ${formatoPrecio.format(servicioSeleccionado.priceArs)}`
        : '• Precio: a confirmar',
      `• Día: ${formatoFecha.format(fecha)}`,
      `• Horario preferido: ${formatoHorario.format(horario)}`,
      nombre.trim() ? `• Mi nombre: ${nombre.trim()}` : '',
      comentario.trim() ? `• Comentario: ${comentario.trim()}` : '',
      '',
      'Entiendo que el turno queda sujeto a confirmación.',
    ].filter(Boolean)
    const enlace = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(lineasMensaje.join('\n'))}`
    try {
      setMensaje('')
      await Linking.openURL(enlace)
      void registrarEvento('booking_click')
    } catch (errorSolicitud) {
      setMensaje('No se pudo abrir WhatsApp. Revisá que esté disponible en el dispositivo.')
    }
  }

  return (
    <>
      <View style={estilosInicio.section}>
        <Text style={estilosInicio.sectionKicker}>ELEGÍ TU PAUSA</Text>
        <Text style={estilosInicio.sectionTitle}>Un masaje, <Text style={estilosInicio.italic}>a tu manera.</Text></Text>
        {!!errorServicios && <Text accessibilityRole="alert" style={estilosInicio.error}>{errorServicios}</Text>}
        {servicios.map((servicio) => {
          const activo = (servicioSeleccionado?.id ?? servicios[0]?.id) === servicio.id
          const presentacionServicio = obtenerPresentacionServicio(servicio)
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              key={servicio.id}
              onPress={() => setServicioSeleccionadoId(servicio.id)}
              style={[estilosInicio.service, activo && estilosInicio.serviceActive]}
            >
              <View style={estilosInicio.serviceHeader}>
                <Text style={estilosInicio.serviceName}>{presentacionServicio.nombre}</Text>
                <Text style={estilosInicio.serviceDuration}>{servicio.durationMinutes} min</Text>
              </View>
              <Text style={estilosInicio.serviceDetail}>{presentacionServicio.descripcion}</Text>
              <Text style={estilosInicio.price}>{servicio.priceArs > 0
                ? formatoPrecio.format(servicio.priceArs)
                : 'Precio a consultar'}</Text>
            </Pressable>
          )
        })}
        {!errorServicios && servicios.length === 0 && <Text style={estilosInicio.priceNote}>Cargando servicios…</Text>}
        <Text style={estilosInicio.priceNote}>El valor se confirma por WhatsApp si todavía no fue publicado.</Text>
      </View>

      <View style={estilosInicio.section}>
        <Text style={estilosInicio.sectionKicker}>PEDÍ TU TURNO</Text>
        <Text style={estilosInicio.sectionTitle}>¿Cuándo te gustaría venir?</Text>
        <Text style={estilosInicio.fieldLabel}>Día que preferís</Text>
        <Pressable accessibilityLabel="Elegir día" accessibilityRole="button" onPress={elegirFecha} style={estilosInicio.picker}>
          <Text style={fecha ? estilosInicio.pickerValue : estilosInicio.pickerPlaceholder}>
            {fecha ? formatoFecha.format(fecha) : 'Elegí una fecha'}
          </Text>
          <Text style={estilosInicio.pickerIcon}>▦</Text>
        </Pressable>
        <Text style={estilosInicio.fieldLabel}>Horario preferido</Text>
        <Pressable accessibilityLabel="Elegir horario" accessibilityRole="button" onPress={() => setSelectorHorarioVisible(true)} style={estilosInicio.picker}>
          <Text style={horario ? estilosInicio.pickerValue : estilosInicio.pickerPlaceholder}>
            {horario ? formatoHorario.format(horario) : 'Elegí un horario'}
          </Text>
          <Text style={estilosInicio.pickerIcon}>◷</Text>
        </Pressable>
        <Text style={estilosInicio.fieldLabel}>Tu nombre (opcional)</Text>
        <TextInput
          accessibilityLabel="Tu nombre, opcional"
          autoComplete="name"
          onChangeText={setNombre}
          placeholder="¿Cómo te llamás?"
          placeholderTextColor={colores.textoPlaceholder}
          style={estilosInicio.input}
          value={nombre}
        />
        <Text style={estilosInicio.fieldLabel}>¿Querés contarme algo? (opcional)</Text>
        <TextInput
          accessibilityLabel="Comentario, opcional"
          multiline
          onChangeText={setComentario}
          placeholder="Por ejemplo, qué zona te gustaría trabajar"
          placeholderTextColor={colores.textoPlaceholder}
          style={[estilosInicio.input, estilosInicio.bookingCommentInput]}
          value={comentario}
        />
        {!!mensaje && <Text accessibilityRole="alert" style={estilosInicio.error}>{mensaje}</Text>}
        <Pressable accessibilityRole="button" disabled={!servicioSeleccionado} onPress={solicitarTurno} style={[estilosInicio.button, !servicioSeleccionado && estilosInicio.buttonDisabled]}>
          <Text style={estilosInicio.buttonText}>{servicioSeleccionado ? 'Pedir turno por WhatsApp ↗' : 'Cargando servicios…'}</Text>
        </Pressable>
        <Text style={estilosInicio.note}>Enviar la consulta no confirma una reserva.</Text>
      </View>
      <Modal
        animationType="fade"
        onRequestClose={() => setSelectorHorarioVisible(false)}
        transparent
        visible={selectorHorarioVisible}
      >
        <View style={estilosInicio.timePickerBackdrop}>
          <View style={estilosInicio.timePickerCard}>
            <Text style={estilosInicio.timePickerTitle}>Elegí un horario</Text>
            <Text style={estilosInicio.timePickerNote}>Disponible de 08:00 a 21:00, cada 30 minutos.</Text>
            <FlatList
              columnWrapperStyle={estilosInicio.timePickerRow}
              data={opcionesHorarios}
              keyExtractor={(elemento) => elemento}
              numColumns={3}
              style={estilosInicio.timePickerList}
              renderItem={({ item: elemento }) => {
                const activo = horarioSeleccionado === elemento
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: activo }}
                    onPress={() => seleccionarHorario(elemento)}
                    style={[estilosInicio.timeOption, activo && estilosInicio.timeOptionActive]}
                  >
                    <Text style={[estilosInicio.timeOptionText, activo && estilosInicio.timeOptionTextActive]}>{elemento}</Text>
                  </Pressable>
                )
              }}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectorHorarioVisible(false)}
              style={estilosInicio.timePickerCancel}
            >
              <Text style={estilosInicio.timePickerCancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  )
})

export default SeccionReservaTurno
