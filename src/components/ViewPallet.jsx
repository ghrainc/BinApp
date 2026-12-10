import axios from 'axios';
import { ImageBackground } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useSelector } from 'react-redux';
import useResponsive from '../hooks/useResponsive';
const ghraDark = require('../../assets/images/ghra_dark.jpg');

// Parses "MM/DD/YYYY" or "YYYY-MM-DD..." into a local Date (null if unparseable)
function parseExpiry(value) {
    if (!value) return null;
    const str = String(value).trim();
    let m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return new Date(parseInt(m[3]), parseInt(m[1]) - 1, parseInt(m[2]));
    m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
}

// True when the expiry date is before today
function isExpired(value) {
    const d = parseExpiry(value);
    if (!d) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return d < today;
}

// Returns a Set of indexes that should show "PICK FIRST":
// for each SKU listed more than once, the entry with the earliest expiry date
function getPickFirstSet(items) {
    const result = new Set();
    if (!items || items.length < 2) return result;
    const groups = {};
    items.forEach((item, i) => {
        const key = item.sku ?? item.itemId;
        if (key === undefined || key === null) return;
        (groups[key] = groups[key] || []).push(i);
    });
    Object.values(groups).forEach(indexes => {
        if (indexes.length < 2) return;
        let earliestIdx = null;
        let earliestTime = null;
        let tie = false;
        indexes.forEach(i => {
            const d = parseExpiry(items[i].expiryDate);
            if (!d) return;
            const t = d.getTime();
            if (earliestTime === null || t < earliestTime) {
                earliestTime = t;
                earliestIdx = i;
                tie = false;
            } else if (t === earliestTime) {
                tie = true;
            }
        });
        if (earliestIdx !== null && !tie) result.add(earliestIdx);
    });
    return result;
}

const ViewPallet = ({}) => {
    const { hp, rs, wp } = useResponsive();
    const palletRef = useRef();
    const palletRemoveItemRef = useRef();
    const removePalletRef = useRef();
    const palletMergeItemRef = useRef();
    const binPalletRef = useRef();
    const binPalletItemRef = useRef();


    const [palletId, setPalletId] = useState(0);
    const [palletErr, setPalletErr] = useState("");
    const [getPalletErrVisible, setGetPalletErrVisible] = useState(false);
    const [palletData, setPalletData] = useState([]);
    const [palletEntered, setPalletEntered] = useState(false);

    const [showAddItems, setShowAddItems] = useState(false);

    const [removePalletItem, setRemovePalletItem] = useState("");
    const [showRemoveItems, setShowRemoveItems] = useState(false);
    
    const [mergePalletId, setMergePalletId] = useState(0);
    const [showMerge, setShowMerge] = useState(false);
    const [palletToMergeData, setPalletToMergeData] = useState([]);
    const [palletMergeErr, setPalletMergeErr] = useState("");
    const [palletMergeVisible, setPalletMergeVisible] = useState(false);
    const [getPalletMergeErrVisible, setGetPalletMergeErrVisible] = useState(false);

    const [binPallet, setBinPallet] = useState("");
    const [showAddBinPallet, setShowAddBinPallet] = useState(false);
    const [binPalletEntered, setBinPalletEntered] = useState(false);
    const [palletRemoveEntered, setPalletRemoveEntered] = useState(false);
    const [mergePalletEntered, setMergePalletEntered] = useState(false);

    const [removeBinPallet, setRemoveBinPallet] = useState("");

    const [binPalletItem, setBinPalletItem] = useState("");
    const [binPalletData, setBinPalletData] = useState([]);
    const [binPalletIndex, setBinPalletIndex] = useState();
    const [isBinPalletItemFound, setIsBinPalletItemFound] = useState(false);
    const [onPallet, setOnPallet] = useState(false);
    const [qtyInput, setQtyInput] = useState(0);
    const [itemQty, setItemQty] = useState(0);
    const [expiry, setExpiry] = useState("");

    const [isPallet, setIsPallet] = useState();

    const [submitting, setSubmitting] = useState(false);

    const currentDate = new Date;
    const [defaultDate, setDefaultDate] = useState(Date.now());
    const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
    const [selectedDay, setSelectedDay] = useState(currentDate.getDay());
    const [selected, setSelected] = useState();

    const [modalVisible, setModalVisible] = useState(false);
    const [removeVisible, setRemoveVisible] = useState(false);

    const [errVisible, setErrVisible] = useState(false);
    const [errMsg, setErrMsg] = useState(false);

    const employeeID = useSelector(state => state.items.employeeId);

    async function getPallet() {
        console.log("getPallet JSON: ", {
            token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
            palletId: palletId
        });
        try {
            const response = await axios.post('http://192.168.2.165:81/api/Pallet/getPalletDetail', {
            token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
            palletId: palletId
        })

            if (!response?.data?.success) {
                console.log("getPallet failed: ", response.data.reason);
                setPalletErr(response.data.reason);
                setGetPalletErrVisible(true);
                setPalletId("");
                setPalletEntered(false);
            } else {
                console.log("getPallet: ", response.data.palletDetailData);
                setPalletData(response.data.palletDetailData);
            }

        } catch (err) {
            console.log("error: ", err?.message);
            setPalletErr(err?.message);
            setGetPalletErrVisible(true);
            setPalletEntered(false);
            setPalletId("");
        }
    }

    async function getPalletToMerge() {
        console.log("mergePalletId: ", mergePalletId);
        try {
            const response = await axios.post('http://192.168.2.165:81/api/Pallet/getPalletDetail', {
            token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
            palletId: mergePalletId
        })

            if (!response?.data?.success) {
                console.log("getPalletToMerge failed");
                setPalletMergeErr(response.data.reason);
                setGetPalletMergeErrVisible(true);
            } else {
                console.log("getPalletToMerge: ", response.data.palletDetailData);
                setPalletToMergeData(response.data.palletDetailData);
            }

        } catch (err) {
            console.log("error: ", err?.message);
            setPalletMergeErr(err?.message);
            setGetPalletMergeErrVisible(true);
        }
    }

    async function getItemsByPallet () {
        console.log("itemsByPallet JSON: ", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                palletId: binPallet,
                upc: binPalletItem
            })
        try {
            const response = await axios.post("http://192.168.2.165:81/api/Pallet/getPalletDetailByUPC", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                palletId: binPallet,
                upc: binPalletItem
            })

            if (response.data.success) {
                console.log("itemsByPallet: ", response.data);
                setBinPalletData(response.data.palletDetailData);
            } else {
                console.log("itemsByPallet Failed: ", response.data.reason);
                setBinPalletEntered(false);
                setBinPalletItem("");
                setBinPallet("");
                setErrMsg(response.data.reason);
                setErrVisible(true);
            }
        } catch (err) {
            console.log("itemsByPallet error: ", err.message);
            setBinPalletEntered(false);
            setBinPalletItem("");
            setBinPallet("");
            setErrMsg(err.message);
            setErrVisible(true);
        }
    }

    async function getItemsToRemove () {
        try {
            const response = await axios.post("http://192.168.2.165:81/api/Pallet/getPalletDetailByUPC", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                palletId: palletId,
                upc: removePalletItem
            })

            if (response.data.success) {
                console.log("itemsByPallet: ", response.data);
                setBinPalletData(response.data.palletDetailData);
                // setModalVisible(true);
            } else {
                console.log("itemsByPallet Failed: ", response.data.reason);
                setPalletRemoveEntered(false);
                setRemovePalletItem("");
                setErrMsg(response.data.reason);
                setErrVisible(true);
            }
        } catch (err) {
            console.log("itemsByPallet error: ", err.message);
            setPalletRemoveEntered(false);
            setRemovePalletItem("");
            setErrMsg(err.message);
            setErrVisible(true);
        }
    }

    async function GetItemsByBin () {
        try {
            const response = await axios.post("http://192.168.2.165:81/api/Pallet/getBinDetailByUPC", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                binNumber: binPallet,
                upc: binPalletItem
            })

            if (response.data.success) {
                console.log("itemsByBin: ", response.data);
                setBinPalletData(response.data.binDetailData);

                // for (let i = 0; i < binPalletData.length; i++) {
                //     if (palletData[i].itemId === binPalletData[0].itemId) {
                //         setExpiry(palletData[i].expiryDate);
                //         console.log("expiry: ", palletData[i].expiryDate);
                //     }
                // }

            } else {
                console.log("itemsByBin failed: ", response.data.reason);
                setBinPalletEntered(false);
                setBinPalletItem("");
                setBinPallet("");
                setErrMsg(response.data.reason);
                setErrVisible(true);
            }
        } catch (err) {
            console.log("itemsByBin error: ", err.message);
            setBinPalletEntered(false);
            setBinPalletItem("");
            setBinPallet("");
            setErrMsg(err.message);
            setErrVisible(true);
        }
    }

    async function transferToPallet () {
        console.log("transferToPallet binData: ", binPalletData);
        console.log("transferToPallet JSON: ", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                palletDataId: binPalletData[binPalletIndex].palletDataId,
                toPalletId: binPallet,
                quantity: qtyInput,
                employeeId: employeeID,
            });
        if (submitting) return;
        setSubmitting(true);

        try {
            const response = await axios.post("http://192.168.2.165:81/api/Pallet/transferPalletItem", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                palletDataId: binPalletData[binPalletIndex].palletDataId,
                toPalletId: palletId,
                quantity: qtyInput,
                employeeId: employeeID,
            })

            if (response.data.success) {
                console.log("transferToPallet: ", response.data.success);
                setModalVisible(true);
            } else {
                console.log("transferToPallet failed: ", response.data);
                setErrMsg(response.data.reason);
                setErrVisible(true);
            }
        } catch (err) {
            console.log("transferToPallet error: ", err.message);
            setErrMsg(err.code === 'ECONNABORTED' ? "Server didn't respond – try again" : err.message);
            setErrVisible(true);
        } finally {
            setSubmitting(false);
        }
    }

    async function transferToBin () {
        console.log("transferToBin: ", "hi");
        console.log("transferToBin JSON: ", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                fromBin: binPallet,
                itemId: binPalletData[binPalletIndex].itemId,
                quantity: qtyInput,
                toPalletId: palletId,
                expiryDate: selected,
                employeeId: employeeID
            });
        try {
            const response = await axios.post("http://192.168.2.165:81/api/Pallet/transferBinItem", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                fromBin: binPallet,
                itemId: binPalletData[binPalletIndex].itemId,
                quantity: qtyInput,
                toPalletId: parseInt(palletId),
                expiryDate: selected,
                employeeId: employeeID
            })

            if (response.data.success) {
                console.log("transferToBin: ", response.data.success);
                setModalVisible(true);
            } else {
                console.log("transferToBin failed: ", response.data.reason);
                setErrMsg(response.data.reason);
                setErrVisible(true);
            }
        } catch (err) {
            console.log("transferToBin error: ", err.message);
            console.log("status:", err.response?.status);
console.log("data:", JSON.stringify(err.response?.data, null, 2));
console.log("sent:", err.config?.data);
            setErrMsg(err.message);
            setErrVisible(true);
        }
    }

        async function removeItem (origin) {
                console.log("remove API: ", "http://192.168.2.165:81/api/Pallet/" + origin);
            try {

                if (origin === 'transferPalletItem') {
                    console.log("remove pallet Item JSON: ", {
                            token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                            palletDataId: binPalletData[binPalletIndex].palletDataId,
                            toPalletId: removeBinPallet,
                            quantity: qtyInput,
                            employeeId: employeeID,
                        });


                    const response = await axios.post("http://192.168.2.165:81/api/Pallet/" + origin, {
                        token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                        palletDataId: binPalletData[binPalletIndex].palletDataId,
                        toPalletId: removeBinPallet,
                        quantity: qtyInput,
                        employeeId: employeeID,
                    })

                    if (response.data.success) {
                        console.log("transferToPallet: ", response.data.success);
                        setRemoveVisible(true);
                    } else {
                        console.log("removeFromPallet failed: ", response.data);
                        setRemoveBinPallet("");
                        setErrMsg(response.data.reason);
                        setErrVisible(true);
                    }
                }

                if (origin === 'transferBinItem') {
                    console.log("remove bin item JSON: ", {
                        token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                        itemId: binPalletData[binPalletIndex].itemId,
                        quantity: qtyInput,
                        toPalletId: palletId,
                        expiryDate: binPalletData[binPalletIndex].expiryDate,
                        fromBin: removeBinPallet,
                        employeeId: employeeID,
                    });
                    const response = await axios.post("http://192.168.2.165:81/api/Pallet/" + origin, {
                        token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                        itemId: binPalletData[binPalletIndex].itemId,
                        quantity: qtyInput,
                        toPalletId: palletId,
                        expiryDate: binPalletData[binPalletIndex].expiryDate,
                        fromBin: removeBinPallet,
                        employeeId: employeeID,
                    })

                    if (response.data.success) {
                        console.log("transferToPallet: ", response.data.success);
                        setRemoveVisible(true);
                    } else {
                        console.log("removeFromPallet failed: ", response.data);
                        setRemoveBinPallet("");
                        setErrMsg(response.data.reason);
                        setErrVisible(true);
                    }
                }
            } catch (err) {
                console.log("transferToPallet error: ", err.message);
                setRemoveBinPallet("");
                setErrMsg(err.message);
                setErrVisible(true);
            }
        }

    async function mergePallets () {
        try {
            const response = await axios.post("http://192.168.2.165:81/api/Pallet/mergePallet", {
                token: 'Yh2k7QSu4l8CZg5p6X3Pna9L0Miy4D3Bvt0JVr87UcOj69Kqw5R2Nmf4FWs03Hdx',
                employeeId: employeeID,
                toPalletId: palletId,
                fromPalletId: mergePalletId
            })

            if (response.data.success) {
                console.log("mergePallets: ", response.data);
                setPalletMergeVisible(true);
            } else {
                console.log("mergePallets failed: ", response.data.reason);
                setErrMsg(response.data.reason);
                setErrVisible(true);
            }
        } catch (err) {
            console.log("mergePallets err: ", err.message);
            setErrMsg(err.message);
            setErrVisible(true);
        }
    }


    useEffect(() => {
        if (palletEntered) {
            getPallet();
        }
    }, [palletEntered])

    useEffect(() => {
        if (palletRemoveEntered) {
            getItemsToRemove();
        }
    }, [palletRemoveEntered])

    useEffect(() => {
        if (isPallet === false && binPalletData.length > 0) {
            for (let i = 0; i < binPalletData.length; i++) {
                for (let k = 0; k < palletData.length; k++) {
                    if (palletData[k].itemId === binPalletData[i].itemId) {
                        console.log("item found in bin");
                        setExpiry(palletData[k].expiryDate);
                        console.log("expiry: ", palletData[i].expiryDate);
                    }
                }
            }
        }
    }, [binPalletData])

    useEffect(() => {
        console.log("binPalletEntered");
        if (binPalletEntered) {
            if (/^\d+$/.test(binPallet)) {
                getItemsByPallet();
                setIsPallet(true);
            } else {
                GetItemsByBin();
                setIsPallet(false);
            }
        }
    }, [binPalletEntered])

    useEffect(() =>{
        if (binPalletIndex >= 0) {
            setIsBinPalletItemFound(true);
            console.log("binPalletIndex item: ", binPalletItem[binPalletIndex]);
        }
    }, [binPalletIndex])

    useEffect(() => {
        if (mergePalletEntered && mergePalletId.length > 0) {
            console.log("getPalletToMerge()");
            getPalletToMerge();
        }
    }, [mergePalletEntered])

    useEffect(() => {
        setItemQty(qtyInput.toString());
    }, [qtyInput])

    useEffect(() => {
        if (!getPalletErrVisible) {
            setPalletErr("");
        }
    }, [getPalletErrVisible])

    const pickFirstPallet = getPickFirstSet(palletData);
    const pickFirstMerge = getPickFirstSet(palletToMergeData);
    const pickFirstBinPallet = getPickFirstSet(binPalletData);

    return (
        <ImageBackground source={ghraDark} resizeMode='contain' style={styles.backgroundImage}>
            <Text style={{color: '#fff', fontSize: rs(30), textAlign: 'center'}}>View Pallet</Text>
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible || palletMergeVisible}
                onRequestClose={() => {
                    
            }}>
                <View style={{backgroundColor: '#000000bb', width: '70%', marginHorizontal: 'auto', marginTop: hp(22), minHeight: rs(125), padding: rs(10), borderRadius: rs(10), borderWidth: 1, borderColor: '#808080'}}>
                    {modalVisible && <Text style={{color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: rs(20)}}>Loaded to Pallet</Text>}
                    {palletMergeVisible && <Text style={{color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: rs(20)}}>Pallets Merged</Text>}
                    <View style={{backgroundColor: '#ff0000', width: rs(100), padding: rs(10), borderRadius: rs(8), marginHorizontal: 'auto', marginTop: rs(20)}}>
                        <TouchableOpacity onPress={() => {
                            setModalVisible(false);
                            router.replace("/menu");
                        }}>
                            <Text style={{color: '#fff', textAlign: 'center', fontSize: rs(20), fontWeight: 'bold'}}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
            <Modal
                animationType="slide"
                transparent={true}
                visible={getPalletErrVisible}
                onRequestClose={() => {
                    
            }}>
                <View style={{backgroundColor: '#000000bb', width: '70%', marginHorizontal: 'auto', marginTop: hp(22), minHeight: rs(125), padding: rs(10), borderRadius: rs(10), borderWidth: 1, borderColor: '#808080'}}>
                    <Text style={{color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: rs(20)}}>{palletErr}</Text>
                    <View style={{backgroundColor: '#ff0000', width: rs(100), padding: rs(10), borderRadius: rs(8), marginHorizontal: 'auto', marginTop: rs(20)}}>
                        <TouchableOpacity onPress={() => {
                            setGetPalletErrVisible(false);
                        }}>
                            <Text style={{color: '#fff', textAlign: 'center', fontSize: rs(20), fontWeight: 'bold'}}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
            <Modal
                animationType="slide"
                transparent={true}
                visible={removeVisible}
                onRequestClose={() => {
                    
            }}>
                <View style={{backgroundColor: '#000000bb', width: '70%', marginHorizontal: 'auto', marginTop: hp(22), minHeight: rs(125), padding: rs(10), borderRadius: rs(10), borderWidth: 1, borderColor: '#808080'}}>
                    <Text style={{color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: rs(20)}}>Removed from Pallet</Text>
                    <View style={{backgroundColor: '#ff0000', width: rs(100), padding: rs(10), borderRadius: rs(8), marginHorizontal: 'auto', marginTop: rs(20)}}>
                        <TouchableOpacity onPress={() => {
                            setRemoveVisible(false);
                            router.replace("/menu");
                        }}>
                            <Text style={{color: '#fff', textAlign: 'center', fontSize: rs(20), fontWeight: 'bold'}}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
            <Modal
                animationType="slide"
                transparent={true}
                visible={errVisible}
                onRequestClose={() => {
                    
            }}>
                <View style={{backgroundColor: '#000000bb', width: '70%', marginHorizontal: 'auto', marginTop: hp(22), minHeight: rs(125), padding: rs(10), borderRadius: rs(10), borderWidth: 1, borderColor: '#808080'}}>
                    <Text style={{color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: rs(20)}}>{errMsg}</Text>
                    <View style={{backgroundColor: '#ff0000', width: rs(100), padding: rs(10), borderRadius: rs(8), marginHorizontal: 'auto', marginTop: rs(20)}}>
                        <TouchableOpacity onPress={() => {
                            // if (binPalletEntered && binPallet.length && binPalletData.length === 0) {
                            //     setBinPallet("");
                            //     setBinPalletItem("");
                            // }
                            // setBinPalletEntered(false);
                            setErrMsg("");
                            setErrVisible(false);
                        }}>
                            <Text style={{color: '#fff', textAlign: 'center', fontSize: rs(20), fontWeight: 'bold'}}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
            <ScrollView>
                {(!showAddItems && !showRemoveItems && !showMerge) && <TextInput 
                    ref={palletRef}
                    placeholder='|||| Scan / Enter pallet number' placeholderTextColor={'#919191'} 
                    style={[styles.skuInput, { padding: rs(25), fontSize: rs(20), height: rs(75), borderRadius: rs(15), marginTop: 40 }]} 
                    showSoftInputOnFocus={false} 
                    submitBehavior="submit"
                    autoFocus={true}
                    value={palletId}
                    disabled={palletEntered}
                    onChangeText={(text) => {
                        // setBin(text);
                        if (!palletEntered) {
                            setPalletId(text);
                        }
                    }} 
                    onKeyPress={(e) => {
                        if (e.nativeEvent.key === 'Enter') {
                            // setEnterSource(true);;
                            setPalletEntered(true);
                        }
                    }}/>}
                    {palletEntered && <TouchableOpacity 
                                        style={{marginTop: rs(40)}}
                                        onPress={() => {
                                            if (palletEntered && !showAddItems && !showRemoveItems && !showMerge) {
                                                console.log("wiping out pallet id")
                                                setPalletData([]);
                                                setPalletId("");
                                                setPalletEntered(false);
                                            } else if (showAddItems && !isBinPalletItemFound) {
                                                setShowAddItems(false);
                                                setBinPalletEntered(false);
                                                setBinPallet("");
                                                setBinPalletItem("");
                                                setBinPalletData([]);
                                            } else if (isBinPalletItemFound && !showRemoveItems) {
                                                setIsBinPalletItemFound(false);
                                                setBinPalletIndex(undefined);
                                            } else if (showRemoveItems && binPalletIndex === undefined) {
                                                console.log("showRemoveItems && binPalletIndex === undefined")
                                                setBinPalletData([]);
                                                setShowRemoveItems(false);
                                                setPalletRemoveEntered(false);
                                                setRemovePalletItem("");
                                                setRemoveBinPallet("");
                                                setIsBinPalletItemFound(false);
                                                setQtyInput(0);
                                            } else if (showRemoveItems && binPalletIndex >= 0) {
                                                console.log("showRemoveItems && binPalletIndex >= 0")
                                                setBinPalletIndex(undefined);
                                                setRemovePalletItem("");
                                                setQtyInput(0);
                                            } else if (showMerge) {
                                                setShowMerge(false);
                                                setMergePalletEntered(false);
                                                setPalletToMergeData([]);
                                            } else {
                                                router.push('/view_pallet');
                                            }
                                        }}>
                        {(palletEntered && !showAddItems && !showRemoveItems && !showMerge) && <Text style={{color: "#fff", fontSize: 15}}>Look up another Pallet</Text>}
                        {(!isBinPalletItemFound && showAddItems) && <Text style={{color: "#fff", fontSize: 15}}>Back to Pallet</Text>}
                        {(showRemoveItems && binPalletIndex === undefined) && <Text style={{color: "#fff", fontSize: 15}}>Back to Pallet</Text>}
                        {(showRemoveItems && binPalletIndex >= 0) && <Text style={{color: "#fff", fontSize: 15}}>Remove another item</Text>}
                        {(isBinPalletItemFound && !showRemoveItems) && <Text style={{color: "#fff", fontSize: 15}}>Add another item</Text>}
                        {showMerge && <Text style={{color: "#fff", fontSize: 15}}>Back to Pallet</Text>}</TouchableOpacity>}
                    {(palletData.length > 0 && (!showAddItems && !showRemoveItems && !showMerge)) && <View style={{marginBottom: rs(80)}}>
                        <View style={{ backgroundColor: '#2b2b2b', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20)}}>
                                <View style={{display: 'flex', flexDirection: 'row', width: '100%', justifyContent: 'space-between'}}>
                                    <Text style={{color: '#979595', marginLeft: 10, fontSize: rs(14)}}>Current Location</Text>
                                    <View style={styles.palletTag}>
                                        <Text style={{color: '#28dba3', fontSize: rs(14)}}>#{palletId}</Text>
                                    </View>
                                </View>
                                <Text style={[styles.palletRow, { fontSize: rs(23), marginLeft: 10, color: '#cacaca'}]}>{palletData.length > 0 && palletData[0].currentBin}</Text>
                        </View>

                        <View style={{ backgroundColor: '#222121', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20), marginBottom: rs(20)}}>
                                <View style={{display: 'flex', flexDirection: 'row', width: '100%', justifyContent: 'space-between'}}>
                                    <Text style={{color: '#979595', marginLeft: 10, fontSize: rs(14)}}>Items on Pallet</Text>
                                </View>
                                {
                                    palletData && palletData.map((item, i) => {
                                        const isPickFirst = pickFirstPallet.has(i);
                                        return <View key={`palletItem-${i}`} style={{ backgroundColor: '#2b2b2b', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20)}}>
                                        <View style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center'}}>
                                            <Text style={{ color: 'white', fontWeight: 'bold'}}>{item.description}</Text>
                                            {isPickFirst && <View style={styles.pickFirstTag}><Text style={styles.pickFirstText}>PICK FIRST</Text></View>}
                                        </View>
                                        <View style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-around', marginTop: 0, flexWrap: 'wrap'}}>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>EXP</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.expiryDate}</Text>
                                                {isExpired(item.expiryDate) && <View style={styles.expiredTag}><Text style={styles.expiredText}>EXPIRED</Text></View>}
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>SKU</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.sku}</Text>
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>QTY</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.quantity}</Text>
                                            </View>
                                        </View>
                                    </View>
                                    })
                                }
                                {/* <View style={{ backgroundColor: '#2b2b2b', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20)}}>
                                    <Text style={{ color: 'white', fontWeight: 'bold'}}>SNICKERS CHOCOLATE KING SIZE 24 - 3.29 OZ</Text>
                                    <Text style={{ color: 'white', fontWeight: 'bold'}}>QTY: 13</Text>
                                    <View style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-around', marginTop: 10, flexWrap: 'wrap'}}>
                                        <View>
                                            <Text style={[styles.palletCol, { fontSize: rs(12) }]}>LOCATION</Text>
                                            <Text style={[styles.palletRow, { fontSize: rs(15) }]}>LANE-01</Text>
                                        </View>
                                        <View>
                                            <Text style={[styles.palletCol, { fontSize: rs(12) }]}>SKU</Text>
                                            <Text style={[styles.palletRow, { fontSize: rs(15) }]}></Text>
                                        </View>
                                        <View>
                                            <Text style={[styles.palletCol, { fontSize: rs(12) }]}>EXP</Text>
                                            <Text style={[styles.palletRow, { fontSize: rs(15) }]}></Text>
                                        </View>
                                    </View>
                                </View> */}
                        </View>
                        <TouchableOpacity 
                        style={{ backgroundColor: '#1dac7f', paddingBottom: 20, borderRadius: 20}}
                        onPress={() => {
                            setShowAddItems(true);
                        }}>
                            <Text style={{color: 'white', fontSize: 20, textAlign: 'center', fontWeight: 'bold', marginTop: 15}}>+ Add Items</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={{ backgroundColor: '#c51e1e', marginTop: rs(20), paddingBottom: 20, borderRadius: 20}}
                            onPress={() => {
                                setShowRemoveItems(true);
                            }}
                            >
                            <Text style={{color: 'white', fontSize: 20, textAlign: 'center', fontWeight: 'bold', marginTop: 15}}>- Remove Items</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={{ backgroundColor: '#222222', marginTop: rs(20), paddingBottom: 20, borderRadius: 20}}
                            onPress={() => {
                                setShowMerge(true);
                            }}>
                            <Text style={{color: 'white', fontSize: 20, textAlign: 'center', fontWeight: 'bold', marginTop: 15}}>🤼 Merge Pallets</Text>
                        </TouchableOpacity>
                    </View>}
                    {
                        showAddItems && <View>
                            <TextInput 
                                ref={binPalletRef}
                                placeholder='|||| Scan / Enter pallet or bin' placeholderTextColor={'#919191'} 
                                style={[styles.skuInput, { padding: rs(25), fontSize: rs(20), height: rs(75), borderRadius: rs(15), marginTop: 40 }]} 
                                showSoftInputOnFocus={false} 
                                submitBehavior="submit"
                                autoFocus={true}
                                value={binPallet} 
                                onChangeText={(text) => {
                                    // setBin(text);
                                    setBinPallet(text);
                                }} 
                                onKeyPress={(e) => {
                                    if (e.nativeEvent.key === 'Enter') {
                                        // setEnterSource(true);
                                        // setBinPalletEntered(true);
                                    }
                            }}/>
                        </View>
                    }
                    {
                        showRemoveItems && <View>
                            <TextInput 
                                ref={palletRemoveItemRef}
                                placeholder='|||| Scan / Enter item' placeholderTextColor={'#919191'} 
                                style={[styles.skuInput, { padding: rs(25), fontSize: rs(20), height: rs(75), borderRadius: rs(15), marginTop: 40 }]} 
                                showSoftInputOnFocus={false} 
                                submitBehavior="submit"
                                autoFocus={true}
                                value={removePalletItem} 
                                onChangeText={(text) => {
                                    // setBin(text);
                                    setRemovePalletItem(text);
                                }} 
                                onKeyPress={(e) => {
                                    if (e.nativeEvent.key === 'Enter') {
                                        // setEnterSource(true);
                                        setPalletRemoveEntered(true);
                                    }
                            }}/>
                        </View>
                    }

                    {
                        showMerge && <View>
                            <TextInput 
                                ref={palletMergeItemRef}
                                placeholder='|||| Scan / Enter other pallet' placeholderTextColor={'#919191'} 
                                style={[styles.skuInput, { padding: rs(25), fontSize: rs(20), height: rs(75), borderRadius: rs(15), marginTop: 40 }]} 
                                showSoftInputOnFocus={false} 
                                submitBehavior="submit"
                                autoFocus={true}
                                // value={bin} 
                                onChangeText={(text) => {
                                    // setBin(text);
                                    setMergePalletId(text);
                                }} 
                                onKeyPress={(e) => {
                                    if (e.nativeEvent.key === 'Enter') {
                                        // setEnterSource(true);
                                        setMergePalletEntered(true);
                                    }
                            }}/>

                                {
                                    palletToMergeData && palletToMergeData.map((item, i) => {
                                        const isPickFirst = pickFirstMerge.has(i);
                                        return <View key={`palletItem-${i}`} style={{ backgroundColor: '#2b2b2b', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20)}}>
                                        <View style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center'}}>
                                            <Text style={{ color: 'white', fontWeight: 'bold'}}>{item.description}</Text>
                                            {isPickFirst && <View style={styles.pickFirstTag}><Text style={styles.pickFirstText}>PICK FIRST</Text></View>}
                                        </View>
                                        <View style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-around', marginTop: 0, flexWrap: 'wrap'}}>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>EXP</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.expiryDate}</Text>
                                                {isExpired(item.expiryDate) && <View style={styles.expiredTag}><Text style={styles.expiredText}>EXPIRED</Text></View>}
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>SKU</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.sku}</Text>
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>QTY</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.quantity}</Text>
                                            </View>
                                        </View>
                                    </View>
                                    })
                                }
                                {
                                    (palletToMergeData && palletToMergeData.length > 0) && <TouchableOpacity 
                                style={{backgroundColor: '#1D9E75', width: '90%', padding: rs(10), borderRadius: rs(10), marginHorizontal: 'auto', marginTop: rs(10), marginBottom: rs(80)}}
                                onPress={() => {
                                    mergePallets();
                                }}>
                                <Text style={{color: 'white', textAlign: 'center', fontWeight: 'bold'}}>Merge Pallets #{palletId} & #{mergePalletId}</Text>
                            </TouchableOpacity>
                                }
                        </View>
                    }

                    {(palletRemoveEntered && binPalletData.length > 0) && <View style={{ backgroundColor: '#2b2b2b', borderRadius: rs(10), padding: rs(10), marginTop: rs(10), marginBottom: rs(75)}}>
                        {(!binPalletIndex && binPalletIndex != 0) && binPalletData.map((item, i) => {
                                    const isPickFirst = pickFirstBinPallet.has(i);
                                    return <TouchableOpacity 
                                                key={`binPalletItem-${i}`} 
                                                style={{ backgroundColor: '#2b2b2b', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20)}}
                                                onPress={() => {
                                                    setBinPalletIndex(i);
                                                }}
                                                >
                                        <View style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center'}}>
                                            <Text style={{ color: 'white', fontWeight: 'bold'}}>{item.description}</Text>
                                            {isPickFirst && <View style={styles.pickFirstTag}><Text style={styles.pickFirstText}>PICK FIRST</Text></View>}
                                        </View>
                                        <View style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-around', marginTop: 0, flexWrap: 'wrap'}}>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>EXP</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.expiryDate}</Text>
                                                {isExpired(item.expiryDate) && <View style={styles.expiredTag}><Text style={styles.expiredText}>EXPIRED</Text></View>}
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>SKU</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.sku}</Text>
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>QTY</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.quantity}</Text>
                                            </View>
                                        </View>
                                    </TouchableOpacity>})
                            }
                            
                            <View>
                                {(binPalletIndex >= 0 && showRemoveItems) && <View>
                                        <Text style={{ color: '#b4b4b4'}}>{binPalletData[binPalletIndex].description}</Text>
                                        <View style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around'}}>
                                            <Text style={{ color: '#b4b4b4', fontWeight: 'bold'}}>Pallet:</Text>
                                            <Text style={{ color: '#b4b4b4', fontWeight: 'bold'}}>QTY: {binPalletData[binPalletIndex].quantity}</Text>
                                            <Text style={{ color: '#b4b4b4', fontWeight: 'bold'}}>SKU: {binPalletData[binPalletIndex].sku}</Text>
                                        </View>
                                        <View style={{display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around'}}>
                                            <TouchableOpacity 
                                                style={[styles.qtyBtn, { width: rs(50), height: rs(50), backgroundColor: '#363636', borderWidth: 1, borderRadius: rs(10), borderColor: '#5a5a5a' }]} 
                                                onPress={() => {
                                                    setQtyInput(prevQty => {
                                                        if (prevQty <= 1) {
                                                            return 1;
                                                        } else {
                                                            console.log("decrease qty: ", prevQty);
                                                            return prevQty - 1;
                                                        }
                                                    })
                                            }}><Text style={[styles.qtyBtnText, { fontSize: rs(30) }]}>-</Text></TouchableOpacity>
                                            <TextInput 
                                                // ref={binInputRef}
                                                style={[styles.qtyInput, { color: '#fff', textAlign: 'center', padding: rs(10), width: wp(45), maxWidth: rs(200) }]}
                                                placeholder={'Change quantity'}
                                                placeholderTextColor={'#919191'}
                                                showSoftInputOnFocus={false}
                                                value={itemQty}
                                                keyboardType='number-pad'
                                                onChangeText={(val) => {
                                                    setQtyInput(val === '' ? 0 : parseInt(val) || 0);
                                                    if (parseInt(val) > binPalletData[0].quantity) {
                                                        setQtyInput(binPalletData[0].quantity);
                                                    }
                                                }}   
                                            />
                                            <TouchableOpacity 
                                            style={[styles.qtyBtn, { width: rs(50), height: rs(50), backgroundColor: '#363636', borderWidth: 1, borderRadius: rs(10), borderColor: '#5a5a5a' }]} 
                                            onPress={() => {
                                                setQtyInput(prevQty => {
                                                    return prevQty += 1;
                                                })
                                            }}><Text style={[styles.qtyBtnText, { fontSize: rs(30) }]}>+</Text></TouchableOpacity>
                                        </View>
                                        <TextInput 
                                            ref={removePalletRef}
                                            placeholder='|||| Scan / Enter pallet or bin' placeholderTextColor={'#919191'} 
                                            style={[styles.skuInput, { padding: rs(25), fontSize: rs(20), height: rs(75), borderRadius: rs(15), marginTop: 10, marginBottom: 10 }]} 
                                            showSoftInputOnFocus={false} 
                                            submitBehavior="submit"
                                            autoFocus={true}
                                            value={removeBinPallet} 
                                            onChangeText={(text) => {
                                                // setBin(text);
                                                setRemoveBinPallet(text);
                                            }} 
                                            onKeyPress={(e) => {
                                                if (e.nativeEvent.key === 'Enter') {
                                                    // setEnterSource(true);
                                                    // setBinPalletEntered(true);
                                                }
                                        }}/>
                                        <TouchableOpacity 
                                            style={{backgroundColor: '#1D9E75', width: '90%', padding: rs(10), borderRadius: rs(10), marginHorizontal: 'auto', marginTop: rs(10)}}
                                            onPress={() => {
                                                console.log("remove PRIMARY: ", binPalletData[binPalletIndex].primaryBin);
                                                console.log("remove SECONDARY: ", binPalletData[binPalletIndex].secondaryBin);
                                                if (binPalletData[binPalletIndex].quantity === 0) {
                                                    setRemoveBinPallet("");
                                                    setErrMsg("no quantity to remove");
                                                    setErrVisible(true);
                                                } else if ( /^\d+$/.test(removeBinPallet)) {
                                                    removeItem('transferPalletItem');
                                                } else if (removeBinPallet === binPalletData[binPalletIndex].primaryBin || removeBinPallet === binPalletData[binPalletIndex].secondaryBin) {
                                                    removeItem('transferBinItem');
                                                } else {
                                                    setErrMsg("Enter a valid location");
                                                    setErrVisible(true);
                                                }
                                            }}>
                                            <Text style={{color: 'white', textAlign: 'center', fontWeight: 'bold'}}>Remove from Pallet</Text>
                                        </TouchableOpacity>
                                </View>}
                            </View>                            
                        </View>}

                    {(binPallet.length > 0 && !showMerge) && <View>
                            <TextInput 
                                ref={binPalletItemRef}
                                placeholder='|||| Scan / Enter item' placeholderTextColor={'#919191'} 
                                style={[styles.skuInput, { padding: rs(25), fontSize: rs(20), height: rs(75), borderRadius: rs(15), marginTop: 40 }]} 
                                showSoftInputOnFocus={false} 
                                submitBehavior="submit"
                                autoFocus={true}
                                value={binPalletItem} 
                                onChangeText={(text) => {
                                    // setBin(text);
                                    setBinPalletItem(text);
                                }} 
                                onKeyPress={(e) => {
                                    if (e.nativeEvent.key === 'Enter') {
                                        // setEnterSource(true);
                                        setBinPalletEntered(true);
                                    }
                            }}/>
                        </View>
                    }
                    
                        {(binPalletItem.length > 0 && binPalletData.length > 0 && !isBinPalletItemFound) && <View style={{ backgroundColor: '#2b2b2b', borderRadius: rs(10), padding: rs(10), marginTop: rs(10), marginBottom: rs(75)}}>
                            {binPalletData.map((item, i) => {
                                    const isPickFirst = pickFirstBinPallet.has(i);
                                    return <TouchableOpacity 
                                                key={`binPalletItem-${i}`} 
                                                style={{ backgroundColor: '#2b2b2b', borderColor: '#5f5f5f', borderWidth: 1, borderRadius: rs(10), padding: rs(10), marginTop: rs(20)}}
                                                onPress={() => {
                                                    setBinPalletIndex(i);
                                                }}
                                                >
                                        <View style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center'}}>
                                            <Text style={{ color: 'white', fontWeight: 'bold'}}>{item.description}</Text>
                                            {isPickFirst && <View style={styles.pickFirstTag}><Text style={styles.pickFirstText}>PICK FIRST</Text></View>}
                                        </View>
                                        <View style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-around', marginTop: 0, flexWrap: 'wrap'}}>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>EXP</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.expiryDate}</Text>
                                                {isExpired(item.expiryDate) && <View style={styles.expiredTag}><Text style={styles.expiredText}>EXPIRED</Text></View>}
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>SKU</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.sku}</Text>
                                            </View>
                                            <View>
                                                <Text style={[styles.palletCol, { fontSize: rs(12), color: '#cacaca' }]}>QTY</Text>
                                                <Text style={[styles.palletRow, { fontSize: rs(15), color: '#cacaca' }]}>{item.quantity}</Text>
                                            </View>
                                        </View>
                                    </TouchableOpacity>})

                            }
                        </View>}

                        {(isBinPalletItemFound && !showRemoveItems) && <View style={{ backgroundColor: '#2b2b2b', borderRadius: rs(10), padding: rs(10), marginTop: rs(10), marginBottom: rs(15)}}>
                                <View>
                                        <Text style={{ color: '#b4b4b4'}}>{binPalletData[binPalletIndex].description}</Text>
                                        <View style={{display: 'flex', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around'}}>
                                            <Text style={{ color: '#b4b4b4', fontWeight: 'bold'}}></Text>
                                            <Text style={{ color: '#b4b4b4', fontWeight: 'bold'}}>QTY: {binPalletData[binPalletIndex].quantity}</Text>
                                            <Text style={{ color: '#b4b4b4', fontWeight: 'bold'}}>SKU: {binPalletData[binPalletIndex].sku}</Text>
                                        </View>
                                </View>
                                <View style={{display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around'}}>
                                    <TouchableOpacity 
                                        style={[styles.qtyBtn, { width: rs(50), height: rs(50), backgroundColor: '#363636', borderWidth: 1, borderRadius: rs(10), borderColor: '#5a5a5a' }]} 
                                        onPress={() => {
                                            setQtyInput(prevQty => {
                                                if (prevQty <= 1) {
                                                    return 1;
                                                } else {
                                                    console.log("decrease qty: ", prevQty);
                                                    return prevQty - 1;
                                                }
                                            })
                                        }}>
                                        <Text style={[styles.qtyBtnText, { fontSize: rs(30) }]}>-</Text>
                                    </TouchableOpacity>
                                    <TextInput 
                                        // ref={binInputRef}
                                        style={[styles.qtyInput, { color: '#fff', textAlign: 'center', padding: rs(10), width: wp(45), maxWidth: rs(200) }]}
                                        placeholder={'Change quantity'}
                                        placeholderTextColor={'#919191'}
                                        showSoftInputOnFocus={false}
                                        value={itemQty}
                                        keyboardType='number-pad'
                                        onChangeText={(val) => {
                                            setQtyInput(val === '' ? 0 : parseInt(val) || 0);
                                            if (parseInt(val) > binPalletData[binPalletIndex].quantity) {
                                                setQtyInput(binPalletData[binPalletIndex].quantity);
                                            }
                                        }}   
                                    />
                                    <TouchableOpacity 
                                    style={[styles.qtyBtn, { width: rs(50), height: rs(50), backgroundColor: '#363636', borderWidth: 1, borderRadius: rs(10), borderColor: '#5a5a5a' }]} 
                                    onPress={() => {
                                        setQtyInput(prevQty => {
                                            return prevQty += 1;
                                        })
                                    }}>
                                        <Text style={[styles.qtyBtnText, { fontSize: rs(30) }]}>+</Text>
                                    </TouchableOpacity>
                                </View>
                                {isPallet === true && <TouchableOpacity 
                                    style={{backgroundColor: '#1D9E75', width: '90%', padding: rs(10), borderRadius: rs(10), marginHorizontal: 'auto', marginTop: rs(10)}}
                                    disabled={submitting}
                                    onPress={() => {
                                        transferToPallet();
                                    }}>
                                    <Text style={{color: 'white', textAlign: 'center', fontWeight: 'bold'}}>Add to Pallet</Text>
                                </TouchableOpacity>}

                                {isPallet === false && <View>
                                    <Calendar 
                                        current={defaultDate}
                                        key={defaultDate}
                                        onDayPress={(day) => {
                                            setSelected(day.dateString);
                                            console.log("day: ", day);
                                            setDefaultDate(`${day.dateString}`)
                                        }}
                                        markedDates={{
                                            [selected]: {selected: true}
                                        }}/>
                                    <TouchableOpacity 
                                        style={{backgroundColor: '#1D9E75', width: '90%', padding: rs(10), borderRadius: rs(10), marginHorizontal: 'auto', marginTop: rs(10), marginBottom: rs(40)}}
                                        onPress={() => {
                                            transferToBin();
                                        }}>
                                        <Text style={{color: 'white', textAlign: 'center', fontWeight: 'bold'}}>Add to Bin</Text>
                                    </TouchableOpacity>
                                </View>}
                           </View>}
            </ScrollView>
        </ImageBackground>
    )
}

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        backgroundColor: '#000',
    },
    skuInput: {
        borderColor: "#1D9E75",
        borderWidth: 2,
        color: 'white',
        backgroundColor: "#282928bf",
        width: '95%',
        marginLeft: 'auto',
        marginRight: 'auto',
    },
    qtyInput: {
        borderColor: "#1D9E75",
        borderWidth: 1,
        borderRadius: 10,
    },
    qtyBtnText: {
        color: '#fff',
        textAlign: 'center'
    },
    pickFirstTag: {
        backgroundColor: '#28dba3',
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginLeft: 6,
    },
    pickFirstText: {
        color: '#0b3d2e',
        fontSize: 10,
        fontWeight: 'bold',
    },
    expiredTag: {
        borderColor: '#e5484d',
        borderWidth: 1,
        backgroundColor: '#3a1416',
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 1,
        marginTop: 2,
        alignSelf: 'flex-start',
    },
    expiredText: {
        color: '#ff6b6b',
        fontSize: 10,
        fontWeight: 'bold',
    }
})

export default ViewPallet;