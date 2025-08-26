class AsciiArtConverter {
    constructor() {
        this.initializeElements();
        this.bindEvents();
        this.currentFile = null;
        this.asciiResult = '';
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.originalPreview = document.getElementById('originalPreview');
        this.asciiPreview = document.getElementById('asciiPreview');
        this.convertBtn = document.getElementById('convertBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.charSetSelect = document.getElementById('charSet');
        this.widthSlider = document.getElementById('width');
        this.widthValue = document.getElementById('widthValue');
        this.contrastSlider = document.getElementById('contrast');
        this.contrastValue = document.getElementById('contrastValue');
    }

    bindEvents() {
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        this.uploadArea.addEventListener('drop', this.handleDrop.bind(this));
        this.fileInput.addEventListener('change', this.handleFileSelect.bind(this));
        this.convertBtn.addEventListener('click', this.convertToAscii.bind(this));
        this.downloadBtn.addEventListener('click', this.downloadAscii.bind(this));
        this.copyBtn.addEventListener('click', this.copyAscii.bind(this));
        
        this.widthSlider.addEventListener('input', (e) => {
            this.widthValue.textContent = e.target.value;
        });
        
        this.contrastSlider.addEventListener('input', (e) => {
            this.contrastValue.textContent = parseFloat(e.target.value).toFixed(1);
        });
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    processFile(file) {
        this.currentFile = file;
        
        if (file.type.startsWith('image/')) {
            this.displayImage(file);
        } else if (file.type.startsWith('video/')) {
            this.displayVideo(file);
        }
        
        this.convertBtn.disabled = false;
    }

    displayImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.originalPreview.innerHTML = '';
                this.originalPreview.appendChild(img);
                img.style.maxWidth = '100%';
                img.style.height = 'auto';
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    displayVideo(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const video = document.createElement('video');
            video.controls = true;
            video.style.maxWidth = '100%';
            video.style.height = 'auto';
            video.src = e.target.result;
            
            this.originalPreview.innerHTML = '';
            this.originalPreview.appendChild(video);
        };
        reader.readAsDataURL(file);
    }

    async convertToAscii() {
        if (!this.currentFile) return;

        try {
            this.convertBtn.textContent = '변환 중...';
            this.convertBtn.disabled = true;

            if (this.currentFile.type.startsWith('image/')) {
                await this.convertImageToAscii();
            } else if (this.currentFile.type.startsWith('video/')) {
                await this.convertVideoToAscii();
            }

            this.downloadBtn.disabled = false;
            this.copyBtn.disabled = false;
        } catch (error) {
            console.error('변환 오류:', error);
            alert('변환 중 오류가 발생했습니다.');
        } finally {
            this.convertBtn.textContent = '변환하기';
            this.convertBtn.disabled = false;
        }
    }

    async convertImageToAscii() {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                const width = parseInt(this.widthSlider.value);
                const height = Math.floor((img.height / img.width) * width);
                
                canvas.width = width;
                canvas.height = height;
                
                ctx.drawImage(img, 0, 0, width, height);
                const imageData = ctx.getImageData(0, 0, width, height);
                
                this.asciiResult = this.imageDataToAscii(imageData);
                this.displayAscii();
                resolve();
            };
            img.src = URL.createObjectURL(this.currentFile);
        });
    }

    async convertVideoToAscii() {
        return new Promise((resolve) => {
            const video = document.createElement('video');
            video.onloadeddata = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                const width = parseInt(this.widthSlider.value);
                const height = Math.floor((video.videoHeight / video.videoWidth) * width);
                
                canvas.width = width;
                canvas.height = height;
                
                ctx.drawImage(video, 0, 0, width, height);
                const imageData = ctx.getImageData(0, 0, width, height);
                
                this.asciiResult = this.imageDataToAscii(imageData);
                this.displayAscii();
                resolve();
            };
            video.src = URL.createObjectURL(this.currentFile);
        });
    }

    imageDataToAscii(imageData) {
        const chars = this.getCharSet();
        const contrast = parseFloat(this.contrastSlider.value);
        let ascii = '';
        
        for (let y = 0; y < imageData.height; y++) {
            for (let x = 0; x < imageData.width; x++) {
                const index = (y * imageData.width + x) * 4;
                const r = imageData.data[index];
                const g = imageData.data[index + 1];
                const b = imageData.data[index + 2];
                
                // 그레이스케일 변환
                let gray = 0.299 * r + 0.587 * g + 0.114 * b;
                
                // 대비 조정
                gray = Math.max(0, Math.min(255, (gray - 128) * contrast + 128));
                
                // ASCII 문자로 변환
                const charIndex = Math.floor((gray / 255) * (chars.length - 1));
                ascii += chars[charIndex];
            }
            ascii += '\n';
        }
        
        return ascii;
    }

    getCharSet() {
        const charSets = {
            standard: ' .,:;+=xX$&',
            blocks: ' ░▒▓█',
            simple: ' .#'
        };
        return charSets[this.charSetSelect.value];
    }

    displayAscii() {
        this.asciiPreview.textContent = this.asciiResult;
    }

    downloadAscii() {
        if (!this.asciiResult) return;
        
        const blob = new Blob([this.asciiResult], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ascii_art.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    copyAscii() {
        if (!this.asciiResult) return;
        
        navigator.clipboard.writeText(this.asciiResult).then(() => {
            const originalText = this.copyBtn.textContent;
            this.copyBtn.textContent = '복사됨!';
            setTimeout(() => {
                this.copyBtn.textContent = originalText;
            }, 2000);
        }).catch(err => {
            console.error('복사 실패:', err);
            alert('복사에 실패했습니다.');
        });
    }
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    new AsciiArtConverter();
});