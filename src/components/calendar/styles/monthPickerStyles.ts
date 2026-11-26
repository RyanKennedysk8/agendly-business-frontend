import { fonts } from '@/assets/fonts/fonts';
import { Colors } from '@/colors/color';
import { a, l, td } from '@/constants/responsive';
import { StyleSheet } from 'react-native';

export const monthPickerStyles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '95%',
        backgroundColor: '#FFFFFF',
        borderRadius: td(16),
        padding: l(20),
        elevation: 10,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 5 },
    },
    contaienrIsMonth:{
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonIsMonth:{
        backgroundColor:Colors.corScreen,
        paddingVertical:a(10),
        paddingHorizontal:l(50),
        borderRadius:td(8),
        justifyContent: 'center',
        alignItems: 'center',
    },  
    txtIsMonth:{
        fontSize: td(14),
        fontFamily:fonts.robotoMedium,
        color: Colors.white,
    },
    yearHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: a(20),
    },
    yearText: {
        fontSize: td(18),
        fontWeight: 'bold',
        color: '#111827',
    },
    navButton: {
        padding: l(8),
    },
    navButtonText: {
        fontSize: td(18),
        fontWeight: 'bold',
        color: Colors.corScreen, // Sua cor primária nos controles
    },
    monthsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    monthCell: {
        width: '30%', // Grade de 3 colunas
        aspectRatio: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: a(6),
        borderRadius: td(8),
        backgroundColor:Colors.corContainer,
    },
    monthCellActive: {
        backgroundColor: Colors.corScreen, // Destaque do mês selecionado
    },
    monthText: {
        fontSize: td(13),
        fontWeight: '600',
        color: '#4B5563',
        textTransform: 'capitalize',
    },
    monthTextActive: {
        color: '#FFFFFF',
        fontWeight: '700',
    }
});